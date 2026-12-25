from collections.abc import Sequence
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field

from app.core.schemas import Input, text
from app.moods.schemas import Scores
from app.songs.cards import SongCard
from app.songs.schemas import Visibility
from app.users.schemas import Maker

MOST_SONGS = 200


def keep_each_song_one_time(song_ids: Sequence[UUID]) -> list[UUID]:
    return list(dict.fromkeys(song_ids))


PlaylistTitle = Annotated[str, text(80)]
PlaylistText = Annotated[str, text(300, 0)]
SongIds = Annotated[
    list[UUID], Field(max_length=MOST_SONGS), AfterValidator(keep_each_song_one_time)
]


class PlaylistCard(BaseModel):
    id: UUID
    title: str
    maker: Maker
    visibility: Visibility
    song_count: int
    length_ms: int
    covers: list[Scores]
    is_mine: bool
    is_saved: bool


class PlaylistEntry(BaseModel):
    song_id: UUID
    song: SongCard | None


class PlaylistDetails(PlaylistCard):
    description: str
    entries: list[PlaylistEntry]
    first_maker: Maker | None


class NewPlaylist(Input):
    title: PlaylistTitle
    description: PlaylistText = ""
    song_ids: SongIds = Field(default_factory=list)


class ChangedPlaylist(Input):
    title: PlaylistTitle | None = None
    description: PlaylistText | None = None
    visibility: Visibility | None = None
    shares_private_songs: bool = False


class PlaylistSongs(Input):
    song_ids: SongIds


class AddedSongs(BaseModel):
    added: int
    already_there: int
