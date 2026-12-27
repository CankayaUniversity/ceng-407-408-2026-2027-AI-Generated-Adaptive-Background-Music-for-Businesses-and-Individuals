from datetime import datetime
from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.schemas import Input
from app.moods.schemas import Scores
from app.songs.models import FailureReason
from app.songs.schemas import Description, Genre, Refusal, SongIdea, SongWishes, Title
from app.songs.statuses import SongStatus

SONGS_OF_A_PLAN = 5


class SongIdeas(Input):
    result: Literal["plan"]

    songs: Annotated[list[SongIdea], Field(min_length=SONGS_OF_A_PLAN, max_length=SONGS_OF_A_PLAN)]


type SongIdeasAnswer = Annotated[SongIdeas | Refusal, Field(discriminator="result")]


class PlanState(StrEnum):
    WORKING = "working"
    READY = "ready"
    FAILED = "failed"


class NewPlan(SongWishes):
    pass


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
    summary: str | None
    tags: list[str] | None
    instrumental: bool
    length_ms: int
    created_at: datetime
    songs: list[PlannedSong]
