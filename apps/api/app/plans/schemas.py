from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel

from app.core.schemas import Input
from app.moods.schemas import MoodName, Scores
from app.songs.models import FailureReason
from app.songs.schemas import Description, Genre, SongWishes, Title
from app.songs.statuses import SongStatus

SONGS_OF_A_PLAN = 5


class PlanState(StrEnum):
    WORKING = "working"
    READY = "ready"
    FAILED = "failed"


class NewPlan(SongWishes):
    mood_name: MoodName | None = None


class ChosenSong(Input):
    request_id: UUID
    title: Title | None = None
    description: Description | None = None


class PlannedSong(BaseModel):
    number: int
    title: str
    description: str
    genre: Genre
    tempo: int
    tags: list[str]
    status: SongStatus | None


class Plan(Scores):
    id: UUID
    state: PlanState
    failure: FailureReason | None
    wish: str
    mood_name: str | None
    place: str | None
    summary: str | None
    tags: list[str] | None
    instrumental: bool
    length_ms: int
    created_at: datetime
    songs: list[PlannedSong]
