from datetime import timedelta
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.auth.access import SignedIn, visitor
from app.core.database import DatabaseSession
from app.core.limits import Limit
from app.moods.schemas import Scores
from app.songs.cards import SongCard
from app.songs.details import SongSummary
from app.suggestions import home, service
from app.suggestions.schemas import Home
from app.users.models import User

SIMILAR_SONGS_LIMIT = Limit(name="similar_songs", attempts=300, period=timedelta(minutes=1))

router = APIRouter(prefix="/api")


@router.get("/songs/closest")
def list_closest_songs(
    user: SignedIn, session: DatabaseSession, mood: Annotated[Scores, Query()]
) -> list[SongCard]:
    return service.list_closest_songs(session, user, mood)


@router.get("/songs/{song_id}/similar")
def list_similar_songs(
    viewer: Annotated[User | None, Depends(visitor(SIMILAR_SONGS_LIMIT))],
    session: DatabaseSession,
    song_id: UUID,
) -> list[SongSummary]:
    return service.list_similar_songs(session, viewer, song_id)


@router.get("/home")
def read_home(user: SignedIn, session: DatabaseSession) -> Home:
    return home.read_home(session, user)
