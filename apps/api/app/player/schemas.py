from datetime import datetime
from uuid import UUID

from pydantic import BaseModel

from app.core.schemas import Input
from app.songs.cards import SongCard


class NewPlay(Input):
    song_id: UUID


class Play(BaseModel):
    id: UUID
    played_at: datetime
    song: SongCard
