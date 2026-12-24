import logging
from collections.abc import Callable, Sequence

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.songs.lock import is_song_locked
from app.songs.making import delete_audio_of_canceled_song
from app.songs.models import FailureReason, Song, SongState
from app.songs.states import OPEN_STATES, change_state, fail_song
from app.songs.work import end_interrupted_work, has_paid_work

logger = logging.getLogger(__name__)


def find_song_ids(*conditions: sa.ColumnElement[bool]) -> Sequence[int]:
    with Session(engine) as session:
        return session.scalars(sa.select(Song.id).where(*conditions).order_by(Song.id)).all()


def find_open_songs() -> Sequence[int]:
    return find_song_ids(Song.state.in_(OPEN_STATES))


def find_canceled_songs_with_audio() -> Sequence[int]:
    return find_song_ids(Song.state == SongState.CANCELED, Song.file_name.is_not(None))


def end_lost_song(session: Session, song: Song) -> None:
    end_interrupted_work(session, song)

    if song.state is SongState.WAITING:
        change_state(song, SongState.WORKING)

    if has_paid_work(session, song):
        change_state(song, SongState.NEEDS_REVIEW)
    else:
        fail_song(song, FailureReason.OTHER)


def delete_leftover_audio(song_id: int) -> None:
    with Session(engine) as session:
        is_in_work = is_song_locked(session, song_id)

    if not is_in_work:
        delete_audio_of_canceled_song(song_id)


def take_care_of_each(song_ids: Sequence[int], take_care: Callable[[int], None]) -> None:
    for song_id in song_ids:
        try:
            take_care(song_id)
        except Exception:
            logger.exception("care of a song failed", extra={"details": {"song_id": song_id}})
