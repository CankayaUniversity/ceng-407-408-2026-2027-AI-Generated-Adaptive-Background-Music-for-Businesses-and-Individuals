from datetime import datetime
from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.schemas import Input, text

Score = Annotated[float, Field(ge=-1, le=1)]
PlaceName = Annotated[str, text(60)]
MoodName = Annotated[str, text(40)]
Summary = Annotated[str, text(300)]
Tag = Annotated[str, text(30)]
Tags = Annotated[list[Tag], Field(min_length=1, max_length=8)]


class Activity(StrEnum):
    QUIET = "quiet"
    MODERATE = "moderate"
    BUSY = "busy"


class MoodSource(StrEnum):
    PHOTO = "photo"
    WORDS = "words"


class Scores(BaseModel):
    valence: Score
    texture: Score
    energy: Score


class Place(BaseModel):
    place: PlaceName | None


class Mood(Scores, Place, Input):
    activity: Activity

    name: MoodName
    summary: Summary
    tags: Tags


class SavedMood(Mood):
    id: UUID
    source: MoodSource
    created_at: datetime


class Reading(Mood):
    saved_id: UUID | None
    level: Activity
    new_results: list[Activity]


class MoodWords(Input):
    words: Annotated[str, text(300)]


class MoodResult(Input):
    result: Literal["mood"]


class MoodOfWords(Mood, MoodResult):
    pass


class HarmfulText(Input):
    result: Literal["harmful_text"]


type WordsAnswer = Annotated[MoodOfWords | HarmfulText, Field(discriminator="result")]
