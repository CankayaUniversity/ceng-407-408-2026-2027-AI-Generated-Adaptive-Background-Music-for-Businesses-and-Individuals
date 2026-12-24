from collections.abc import Callable
from http import HTTPStatus
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.clients.storage import send_file
from app.core.database import engine
from app.core.language import find_language
from app.songs.answers import SongAnswer, describe_song
from app.songs.schemas import NewSong
from app.songs.service import cancel_song, create_song, find_audio_name, find_song


def create_song_router(access: Callable[..., None]) -> APIRouter:
    router = APIRouter(prefix="/api/songs", dependencies=[Depends(access)])

    @router.post("", status_code=HTTPStatus.ACCEPTED)
    def request_song(request: Request, new_song: NewSong) -> SongAnswer:
        with Session(engine) as session:
            return describe_song(session, create_song(session, new_song), find_language(request))

    @router.get("/{song_id}")
    def read_song(request: Request, song_id: UUID) -> SongAnswer:
        with Session(engine) as session:
            return describe_song(session, find_song(session, song_id), find_language(request))

    @router.post("/{song_id}/cancel")
    def stop_song(request: Request, song_id: UUID) -> SongAnswer:
        with Session(engine) as session:
            return describe_song(session, cancel_song(session, song_id), find_language(request))

    @router.get("/{song_id}/audio", response_class=Response)
    def play_song(request: Request, song_id: UUID) -> Response:
        with Session(engine) as session:
            file_name = find_audio_name(session, song_id)

        return send_file(file_name, request)

    return router
