from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Score = Annotated[float, Field(ge=-1, le=1)]
Summary = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
Tag = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)]


class Activity(StrEnum):
    QUIET = "quiet"
    MODERATE = "moderate"
    BUSY = "busy"


class Mood(BaseModel):
    model_config = ConfigDict(extra="forbid")

    valence: Score
    texture: Score
    energy: Score

    activity: Activity

    summary: Summary
    tags: Annotated[list[Tag], Field(min_length=1, max_length=8)]


class Reading(Mood):
    level: Activity
    new_results: list[Activity]
