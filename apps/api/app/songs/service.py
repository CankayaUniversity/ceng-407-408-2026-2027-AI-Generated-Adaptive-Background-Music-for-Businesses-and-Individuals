from collections.abc import Sequence
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.clients.files import delete_files_later
from app.core.errors import AppError, NotFound
from app.core.pages import Page, read_page
from app.songs.allowance import check_song_allowance
from app.songs.lock import is_song_locked
from app.songs.models import Song, SongState, copy_wishes
from app.songs.schemas import ChangedSong, NewSong
from app.songs.states import OPEN_STATES, WrongStateChange, change_state
from app.songs.statuses import SongStatus, make_song_statuses
from app.songs.tasks import fill_free_places, start_next_songs
from app.users.models import User
from app.users.service import lock_person


class SongAlreadyEnded(AppError):
    status = HTTPStatus.CONFLICT
    code = "song_already_ended"


class SongInWork(AppError):
    status = HTTPStatus.CONFLICT
    code = "song_in_work"


def find_song_of_request(session: Session, user: User, request_id: UUID) -> Song | None:
    return session.scalar(
        sa.select(Song).where(Song.user_id == user.id, Song.request_id == request_id)
    )


def add_song(session: Session, user: User, song: Song) -> Song:
    lock_person(session, user.id)

    earlier_song = find_song_of_request(session, user, song.request_id)

    if earlier_song is not None:
        return earlier_song

    check_song_allowance(session, user)

    song.user_id = user.id

    session.add(song)
    session.flush()

    start_next_songs(session)

    return song


def create_song(session: Session, user: User, new_song: NewSong) -> Song:
    song = add_song(session, user, Song(**new_song.model_dump(), title_language=user.language))

    session.commit()

    return song


def find_own_song(session: Session, user: User, public_id: UUID) -> Song:
    song = session.scalar(
        sa.select(Song).where(Song.user_id == user.id, Song.public_id == public_id)
    )

    if song is None:
        raise NotFound

    return song


def lock_own_song(session: Session, user: User, public_id: UUID) -> Song:
    song = session.scalar(
        sa.select(Song)
        .where(Song.user_id == user.id, Song.public_id == public_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if song is None:
        raise NotFound

    return song


def cancel_song(session: Session, user: User, public_id: UUID) -> Song:
    song = lock_own_song(session, user, public_id)

    if song.state is not SongState.CANCELED:
        try:
            change_state(session, song, SongState.CANCELED)
        except WrongStateChange:
            raise SongAlreadyEnded from None

    session.commit()

    fill_free_places()

    return song


def repeat_song(session: Session, user: User, public_id: UUID, request_id: UUID) -> Song:
    earlier = find_own_song(session, user, public_id)

    song = Song(
        **copy_wishes(earlier),
        request_id=request_id,
        title=earlier.title,
        description=earlier.description,
        genre=earlier.genre,
        tempo=earlier.tempo,
        sound_tags=earlier.sound_tags,
        prompt=earlier.prompt,
    )

    song = add_song(session, user, song)

    session.commit()

    return song


def change_ready_song(session: Session, user: User, public_id: UUID, changes: ChangedSong) -> Song:
    song = lock_own_song(session, user, public_id)

    if song.state is not SongState.READY:
        raise NotFound

    if changes.title is not None:
        song.title = changes.title

    if changes.visibility is not None:
        song.visibility = changes.visibility

    session.commit()

    return song


def remove_song(session: Session, user: User, public_id: UUID) -> None:
    song = lock_own_song(session, user, public_id)

    if song.state in OPEN_STATES or is_song_locked(session, song.id):
        raise SongInWork

    if song.file_name is not None:
        delete_files_later(session, [song.file_name])

    session.delete(song)
    session.commit()


def find_song_status(session: Session, user: User, public_id: UUID) -> SongStatus:
    [status] = make_song_statuses(session, [find_own_song(session, user, public_id)], user)

    return status


def find_song_statuses(
    session: Session, user: User, state: SongState | None, cursor: str | None
) -> Page[SongStatus]:
    songs = sa.select(Song).where(Song.user_id == user.id, Song.hidden_at.is_(None))

    if state is not None:
        songs = songs.where(Song.state == state)

    def make_items(found: Sequence[Song]) -> list[SongStatus]:
        return make_song_statuses(session, found, user)

    return read_page(session, songs, (Song.created_at, Song.id), cursor, make_items)
