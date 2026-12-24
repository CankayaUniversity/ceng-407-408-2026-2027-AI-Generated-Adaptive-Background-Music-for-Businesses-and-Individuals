from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.errors import AppError, NotFound
from app.songs.models import Song, SongState
from app.songs.schemas import NewSong
from app.songs.states import WrongStateChange, change_state
from app.songs.tasks import fill_free_places, start_next_songs


class SongAlreadyEnded(AppError):
    status = HTTPStatus.CONFLICT
    code = "song_already_ended"


class SongNotFinished(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "song_not_finished"


def create_song(session: Session, new_song: NewSong) -> Song:
    new_id = session.scalar(
        postgresql.insert(Song)
        .values(new_song.model_dump())
        .on_conflict_do_nothing(index_elements=[Song.request_id])
        .returning(Song.id)
    )

    if new_id is not None:
        start_next_songs(session)

    song = session.scalars(sa.select(Song).where(Song.request_id == new_song.request_id)).one()

    session.commit()

    return song


def find_song(session: Session, public_id: UUID, *, lock: bool = False) -> Song:
    find = sa.select(Song).where(Song.public_id == public_id)

    song = session.scalar(find.with_for_update() if lock else find)

    if song is None:
        raise NotFound

    return song


def find_audio_name(session: Session, public_id: UUID) -> str:
    song = find_song(session, public_id)

    if song.state is not SongState.READY or song.file_name is None:
        raise NotFound

    return song.file_name


def cancel_song(session: Session, public_id: UUID) -> Song:
    song = find_song(session, public_id, lock=True)

    if song.state is not SongState.CANCELED:
        try:
            change_state(song, SongState.CANCELED)
        except WrongStateChange:
            raise SongAlreadyEnded from None

    session.commit()

    fill_free_places()

    return song
