from datetime import timedelta
from http import HTTPStatus
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends

from app.auth.access import SignedIn, visitor
from app.core.database import DatabaseSession
from app.core.limits import Limit
from app.core.pages import Cursor, Page
from app.playlists import library, service
from app.playlists.schemas import (
    AddedSongs,
    ChangedPlaylist,
    NewPlaylist,
    PlaylistCard,
    PlaylistDetails,
    PlaylistSongs,
)
from app.users.models import User

VISITS_OF_PLAYLISTS = Limit(name="playlists", attempts=300, period=timedelta(minutes=1))

Visitor = Annotated[User | None, Depends(visitor(VISITS_OF_PLAYLISTS))]

router = APIRouter(prefix="/api/playlists")
people_router = APIRouter(prefix="/api/users")


@router.post("", status_code=HTTPStatus.CREATED)
def create_playlist(
    user: SignedIn, session: DatabaseSession, new_playlist: NewPlaylist
) -> PlaylistDetails:
    return service.create_playlist(session, user, new_playlist)


@router.get("")
def list_my_playlists(
    user: SignedIn, session: DatabaseSession, cursor: Cursor = None
) -> Page[PlaylistCard]:
    return library.list_library(session, user, cursor)


@router.get("/{playlist_id}")
def read_playlist(viewer: Visitor, session: DatabaseSession, playlist_id: UUID) -> PlaylistDetails:
    return service.show_playlist(session, viewer, playlist_id)


@router.patch("/{playlist_id}")
def change_playlist(
    user: SignedIn, session: DatabaseSession, playlist_id: UUID, changes: ChangedPlaylist
) -> PlaylistDetails:
    return service.change_playlist(session, user, playlist_id, changes)


@router.delete("/{playlist_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_playlist(user: SignedIn, session: DatabaseSession, playlist_id: UUID) -> None:
    service.mark_as_deleted(session, user, playlist_id)


@router.post("/{playlist_id}/restore", status_code=HTTPStatus.NO_CONTENT)
def restore_playlist(user: SignedIn, session: DatabaseSession, playlist_id: UUID) -> None:
    service.bring_back(session, user, playlist_id)


@router.post("/{playlist_id}/songs")
def add_songs_to_playlist(
    user: SignedIn, session: DatabaseSession, playlist_id: UUID, chosen: PlaylistSongs
) -> AddedSongs:
    return service.add_songs(session, user, playlist_id, chosen)


@router.put("/{playlist_id}/songs")
def replace_songs_of_playlist(
    user: SignedIn, session: DatabaseSession, playlist_id: UUID, chosen: PlaylistSongs
) -> PlaylistDetails:
    return service.replace_songs(session, user, playlist_id, chosen)


@router.post("/{playlist_id}/copy", status_code=HTTPStatus.CREATED)
def copy_playlist(user: SignedIn, session: DatabaseSession, playlist_id: UUID) -> PlaylistDetails:
    return service.make_copy(session, user, playlist_id)


@router.put("/{playlist_id}/save", status_code=HTTPStatus.NO_CONTENT)
def save_playlist(user: SignedIn, session: DatabaseSession, playlist_id: UUID) -> None:
    library.add_to_library(session, user, playlist_id)


@router.delete("/{playlist_id}/save", status_code=HTTPStatus.NO_CONTENT)
def unsave_playlist(user: SignedIn, session: DatabaseSession, playlist_id: UUID) -> None:
    library.remove_from_library(session, user, playlist_id)


@people_router.get("/{username}/playlists")
def list_playlists_of_person(
    viewer: Visitor, session: DatabaseSession, username: str, cursor: Cursor = None
) -> Page[PlaylistCard]:
    return library.list_playlists_of(session, viewer, username, cursor)
