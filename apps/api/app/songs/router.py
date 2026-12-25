from datetime import timedelta
from http import HTTPStatus
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response

from app.auth.access import SignedIn, visitor
from app.core.database import DatabaseSession
from app.core.limits import Limit
from app.core.pages import Cursor, Page
from app.songs import audio_files, likes, service
from app.songs.allowance import SongAllowance, find_song_allowance
from app.songs.cards import SongCard, find_visible_song
from app.songs.details import SongDetails, make_song_details
from app.songs.models import SongState
from app.songs.schemas import ChangedSong, NewSong, SongRequestId
from app.songs.statuses import SongStatus
from app.users.models import User

OPENED_SONGS = Limit(name="opened_songs", attempts=600, period=timedelta(minutes=1))
OPENED_AUDIO = Limit(name="opened_audio", attempts=600, period=timedelta(minutes=1))

router = APIRouter(prefix="/api/songs")


@router.post("", status_code=HTTPStatus.ACCEPTED)
def make_song_from_mood(user: SignedIn, body: NewSong, session: DatabaseSession) -> SongStatus:
    song = service.create_song(session, user, body)

    return service.find_song_status(session, user, song.public_id)


@router.get("")
def list_my_songs(
    user: SignedIn,
    session: DatabaseSession,
    state: SongState | None = None,
    cursor: Cursor = None,
) -> Page[SongStatus]:
    return service.find_song_statuses(session, user, state, cursor)


@router.get("/allowance")
def read_song_allowance(user: SignedIn, session: DatabaseSession) -> SongAllowance:
    return find_song_allowance(session, user)


@router.get("/liked")
def list_liked_songs(
    user: SignedIn, session: DatabaseSession, cursor: Cursor = None
) -> Page[SongCard]:
    return likes.find_liked_cards(session, user, cursor)


@router.get("/{song_id}")
def read_song(
    viewer: Annotated[User | None, Depends(visitor(OPENED_SONGS))],
    song_id: UUID,
    session: DatabaseSession,
) -> SongDetails:
    return make_song_details(session, find_visible_song(session, viewer, song_id), viewer)


@router.patch("/{song_id}")
def change_song(
    user: SignedIn, song_id: UUID, body: ChangedSong, session: DatabaseSession
) -> SongDetails:
    return make_song_details(session, service.change_ready_song(session, user, song_id, body), user)


@router.delete("/{song_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_song(user: SignedIn, song_id: UUID, session: DatabaseSession) -> None:
    service.remove_song(session, user, song_id)


@router.get("/{song_id}/status")
def read_song_status(user: SignedIn, song_id: UUID, session: DatabaseSession) -> SongStatus:
    return service.find_song_status(session, user, song_id)


@router.post("/{song_id}/cancel")
def cancel_my_song(user: SignedIn, song_id: UUID, session: DatabaseSession) -> SongStatus:
    service.cancel_song(session, user, song_id)

    return service.find_song_status(session, user, song_id)


@router.post("/{song_id}/again", status_code=HTTPStatus.ACCEPTED)
def make_song_again(
    user: SignedIn, song_id: UUID, body: SongRequestId, session: DatabaseSession
) -> SongStatus:
    song = service.repeat_song(session, user, song_id, body.request_id)

    return service.find_song_status(session, user, song.public_id)


@router.get("/{song_id}/audio")
def read_audio(
    viewer: Annotated[User | None, Depends(visitor(OPENED_AUDIO))],
    song_id: UUID,
    session: DatabaseSession,
    request: Request,
) -> Response:
    return audio_files.send_audio(session, viewer, song_id, request)


@router.get("/{song_id}/download")
def download_song(user: SignedIn, song_id: UUID, session: DatabaseSession) -> Response:
    return audio_files.send_download(session, user, song_id)


@router.put("/{song_id}/like", status_code=HTTPStatus.NO_CONTENT)
def like_song(user: SignedIn, song_id: UUID, session: DatabaseSession) -> None:
    likes.add_like(session, user, song_id)


@router.delete("/{song_id}/like", status_code=HTTPStatus.NO_CONTENT)
def unlike_song(user: SignedIn, song_id: UUID, session: DatabaseSession) -> None:
    likes.remove_like(session, user, song_id)
