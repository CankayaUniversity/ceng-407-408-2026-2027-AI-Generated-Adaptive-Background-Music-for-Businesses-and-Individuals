from typing import override

from procrastinate import BaseRetryStrategy, RetryDecision
from procrastinate.jobs import Job
from sqlalchemy.orm import Session

from app.admin.providers import connect_music_service, connect_song_planner
from app.admin.service import lock_songs_at_once
from app.core.database import engine
from app.core.queue import CARE_CRON, Queue, add_task, has_open_task, queue
from app.songs.care import (
    delete_leftover_audio,
    end_lost_song,
    find_canceled_songs_with_audio,
    find_songs_in_work,
    take_care_of_each,
)
from app.songs.line import count_taken_places, lock_waiting_songs
from app.songs.lock import is_song_locked
from app.songs.making import TryAgainLater, make_song, open_song
from app.songs.models import FailureReason, SongState
from app.songs.states import change_state, fail_song

SECONDS_BETWEEN_TRIES = (60, 300)
MOST_RESTARTS = 3


class LongerWaitForEachTry(BaseRetryStrategy):
    @override
    def get_retry_decision(self, *, exception: BaseException, job: Job) -> RetryDecision | None:
        if not isinstance(exception, TryAgainLater):
            return None

        waits_before = min(job.attempts, len(SECONDS_BETWEEN_TRIES) - 1)

        return RetryDecision(retry_in={"seconds": SECONDS_BETWEEN_TRIES[waits_before]})


@queue.task(queue=Queue.MUSIC, retry=LongerWaitForEachTry())
def make_waiting_song(*, song_id: int) -> None:
    make_song(connect_song_planner, connect_music_service, song_id)

    fill_free_places()


def fail_waiting_songs(session: Session) -> None:
    for song in lock_waiting_songs(session):
        change_state(session, song, SongState.WORKING)
        fail_song(session, song, FailureReason.UNAVAILABLE)


def start_next_songs(session: Session) -> None:
    songs_at_once = lock_songs_at_once(session)

    if songs_at_once is None:
        fail_waiting_songs(session)

        return

    free_places = max(songs_at_once - count_taken_places(session), 0)

    for song in lock_waiting_songs(session, free_places):
        change_state(session, song, SongState.WORKING)
        add_task(session, make_waiting_song, song_id=song.id)


def fill_free_places() -> None:
    with Session(engine) as session, session.begin():
        start_next_songs(session)


@queue.task(queue=Queue.CARE)
def fill_places_of_deleted_songs() -> None:
    fill_free_places()


def rescue_song(song_id: int) -> None:
    with open_song(song_id) as (session, song):
        if (
            song.state is not SongState.WORKING
            or has_open_task(session, make_waiting_song.name, song_id=song_id)
            or is_song_locked(session, song_id)
        ):
            return

        if song.restarts < MOST_RESTARTS:
            song.restarts += 1

            add_task(session, make_waiting_song, song_id=song_id)
        else:
            end_lost_song(session, song)


@queue.periodic(cron=CARE_CRON)
@queue.task(queue=Queue.CARE, queueing_lock="take_care_of_songs")
def take_care_of_songs(timestamp: int) -> None:
    del timestamp

    take_care_of_each(find_songs_in_work(), rescue_song)

    fill_free_places()

    take_care_of_each(find_canceled_songs_with_audio(), delete_leftover_audio)
