from enum import StrEnum
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app.core.language import Language
from app.moods.schemas import Score, Summary, Tags

Wish = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
MusicPrompt = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=800)]


class SongRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    valence: Score
    texture: Score
    energy: Score

    summary: Summary | None = None
    tags: Tags | None = None

    wish: Wish = ""
    instrumental: bool

    recent_titles: Annotated[list[Title], Field(max_length=20)]
    title_language: Language


class SongPlan(BaseModel):
    model_config = ConfigDict(extra="forbid")

    result: Literal["plan"]

    title: Title
    prompt: MusicPrompt


class RefusalReason(StrEnum):
    ARTIST_NAME = "artist_name"
    HARMFUL_TEXT = "harmful_text"


class Refusal(BaseModel):
    model_config = ConfigDict(extra="forbid")

    result: Literal["refusal"]

    reason: RefusalReason


type PlanAnswer = Annotated[SongPlan | Refusal, Field(discriminator="result")]
