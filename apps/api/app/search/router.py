from fastapi import APIRouter

from app.auth.access import SignedIn
from app.core.database import DatabaseSession
from app.search.schemas import Explore, SearchResults, Words
from app.search.service import explore, find_all
from app.songs.schemas import Genre

router = APIRouter(prefix="/api")


@router.get("/search")
def search(user: SignedIn, words: Words, session: DatabaseSession) -> SearchResults:
    return find_all(session, user, words)


@router.get("/explore")
def read_explore(user: SignedIn, session: DatabaseSession, genre: Genre | None = None) -> Explore:
    return explore(session, user, genre)
