from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.errors import WrongInput
from app.core.pages import Page, read_page
from app.playlists.cards import (
    find_visible_playlist,
    make_playlist_cards,
    select_playlists_of_person,
    select_visible_playlists,
)
from app.playlists.contents import is_own_playlist
from app.playlists.models import Playlist, PlaylistSave
from app.playlists.schemas import PlaylistCard
from app.users.models import User
from app.users.people import find_person


def list_library(session: Session, user: User, cursor: str | None) -> Page[PlaylistCard]:
    is_saved_by_user = sa.and_(
        PlaylistSave.playlist_id == Playlist.id, PlaylistSave.user_id == user.id
    )

    in_library = (
        select_visible_playlists(user)
        .outerjoin(PlaylistSave, is_saved_by_user)
        .where(
            sa.or_(is_own_playlist(user), PlaylistSave.user_id.is_not(None)),
            Playlist.hidden_at.is_(None),
        )
    )

    came_at = sa.func.coalesce(PlaylistSave.created_at, Playlist.created_at)

    return read_page(
        session,
        in_library,
        (came_at, Playlist.id),
        cursor,
        lambda playlists: make_playlist_cards(session, playlists, user),
    )


def list_playlists_of(
    session: Session, viewer: User | None, username: str, cursor: str | None
) -> Page[PlaylistCard]:
    person = find_person(session, username)

    return read_page(
        session,
        select_playlists_of_person(viewer, person),
        (Playlist.created_at, Playlist.id),
        cursor,
        lambda playlists: make_playlist_cards(session, playlists, viewer),
    )


def add_to_library(session: Session, user: User, public_id: UUID) -> None:
    playlist = find_visible_playlist(session, user, public_id)

    if playlist.user_id == user.id:
        raise WrongInput

    session.execute(
        postgresql.insert(PlaylistSave)
        .values(user_id=user.id, playlist_id=playlist.id)
        .on_conflict_do_nothing()
    )

    session.commit()


def remove_from_library(session: Session, user: User, public_id: UUID) -> None:
    playlist = find_visible_playlist(session, user, public_id)

    session.execute(
        sa.delete(PlaylistSave).where(
            PlaylistSave.user_id == user.id, PlaylistSave.playlist_id == playlist.id
        )
    )

    session.commit()
