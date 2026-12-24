from typing import override

from procrastinate import BaseRetryStrategy, RetryDecision
from procrastinate.jobs import Job

from app.admin.providers import connect_language_model, connect_music_service
from app.core.queue import Queue, add_task, has_open_task, queue
from app.songs.care import (
    delete_leftover_audio,
    end_lost_song,
    find_canceled_songs_with_audio,
    find_open_songs,
    take_care_of_each,
)
from app.songs.lock import is_song_locked
from app.songs.making import TryAgainLater, make_song, open_song
from app.songs.states import OPEN_STATES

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
    make_song(connect_language_model, connect_music_service, song_id)


def rescue_song(song_id: int) -> None:
    with open_song(song_id) as (session, song):
        if (
            song.state not in OPEN_STATES
            or has_open_task(session, make_waiting_song.name, song_id=song_id)
            or is_song_locked(session, song_id)
        ):
            return

        if song.restarts < MOST_RESTARTS:
            song.restarts += 1

            add_task(session, make_waiting_song, song_id=song_id)
        else:
            end_lost_song(session, song)


@queue.periodic(cron="*/5 * * * *")
@queue.task(queue=Queue.CARE, queueing_lock="take_care_of_songs")
def take_care_of_songs(timestamp: int) -> None:
    del timestamp

    take_care_of_each(find_open_songs(), rescue_song)

    take_care_of_each(find_canceled_songs_with_audio(), delete_leftover_audio)
