from http import HTTPStatus

from fastapi import APIRouter

from app.auth.access import SignedIn
from app.core.database import DatabaseSession
from app.core.pages import Cursor, Page
from app.player import service
from app.player.schemas import NewPlay, Play

router = APIRouter(prefix="/api/plays")


@router.post("", status_code=HTTPStatus.NO_CONTENT)
def count_play(user: SignedIn, session: DatabaseSession, new_play: NewPlay) -> None:
    service.add_play(session, user, new_play)


@router.get("")
def list_plays(user: SignedIn, session: DatabaseSession, cursor: Cursor = None) -> Page[Play]:
    return service.read_history(session, user, cursor)


@router.delete("", status_code=HTTPStatus.NO_CONTENT)
def clear_history(user: SignedIn, session: DatabaseSession) -> None:
    service.delete_history(session, user)
