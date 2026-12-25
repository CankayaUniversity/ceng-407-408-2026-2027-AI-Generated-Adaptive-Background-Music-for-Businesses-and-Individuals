from typing import Annotated

from fastapi import Query
from pydantic import BaseModel

from app.core.schemas import text
from app.playlists.schemas import PlaylistCard
from app.songs.cards import SongCard
from app.users.schemas import PersonCard

type Words = Annotated[str, text(100), Query()]


class SearchResults(BaseModel):
    songs: list[SongCard]
    playlists: list[PlaylistCard]
    people: list[PersonCard]


class Explore(SearchResults):
    pass
