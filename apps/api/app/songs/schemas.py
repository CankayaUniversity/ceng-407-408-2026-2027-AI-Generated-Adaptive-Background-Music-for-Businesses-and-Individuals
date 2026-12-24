from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from app.core.language import Language
from app.moods.schemas import Score, Summary, Tags

SHORTEST_SONG_MS = 30_000
LONGEST_SONG_MS = 300_000
USUAL_SONG_MS = 120_000
RECENT_TITLES = 20

Wish = Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
MusicPrompt = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=800)]


class UnsavableText(ValueError):
    pass


class SongWishes(BaseModel):
    model_config = ConfigDict(extra="forbid")

    valence: Score
    texture: Score
    energy: Score

    summary: Summary | None = None
    tags: Tags | None = None

    wish: Wish = ""
    instrumental: bool

    title_language: Language

    @field_validator("summary", "tags", "wish")
    @classmethod
    def refuse_text_that_cannot_be_saved[Text: (str | None, list[str] | None)](
        cls, text: Text
    ) -> Text:
        if "\0" in "".join(text or ""):
            raise UnsavableText

        return text


class SongRequest(SongWishes):
    recent_titles: Annotated[list[Title], Field(max_length=RECENT_TITLES)]


class NewSong(SongWishes):
    request_id: UUID
    length_ms: Annotated[int, Field(ge=SHORTEST_SONG_MS, le=LONGEST_SONG_MS)] = USUAL_SONG_MS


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
