from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.errors import AppError, NotFound
from app.core.queue import add_task
from app.songs.models import Song, SongState
from app.songs.schemas import NewSong
from app.songs.states import WrongStateChange, change_state
from app.songs.tasks import make_waiting_song


class SongAlreadyEnded(AppError):
    status = HTTPStatus.CONFLICT
    code = "song_already_ended"


def create_song(session: Session, new_song: NewSong) -> Song:
    new_id = session.scalar(
        postgresql.insert(Song)
        .values(new_song.model_dump())
        .on_conflict_do_nothing(index_elements=[Song.request_id])
        .returning(Song.id)
    )

    if new_id is not None:
        add_task(session, make_waiting_song, song_id=new_id)

    song = session.scalars(sa.select(Song).where(Song.request_id == new_song.request_id)).one()

    session.commit()

    return song


def cancel_song(session: Session, public_id: UUID) -> Song:
    find_song = sa.select(Song).where(Song.public_id == public_id).with_for_update()

    song = session.scalar(find_song)

    if song is None:
        raise NotFound

    if song.state is not SongState.CANCELED:
        try:
            change_state(song, SongState.CANCELED)
        except WrongStateChange:
            raise SongAlreadyEnded from None

    session.commit()

    return song
