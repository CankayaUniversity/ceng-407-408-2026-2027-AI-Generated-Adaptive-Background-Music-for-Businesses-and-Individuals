from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field

from app.core.language import Language
from app.core.schemas import Input, text
from app.moods.schemas import Scores, Summary, Tags

SHORTEST_SONG_MS = 30_000
LONGEST_SONG_MS = 300_000
USUAL_SONG_MS = 120_000
SLOWEST_TEMPO = 40
FASTEST_TEMPO = 220
RECENT_TITLES = 20

LONGEST_DESCRIPTION = 800

Wish = Annotated[str, text(200, 0)]
Title = Annotated[str, text(60)]
Description = Annotated[str, text(LONGEST_DESCRIPTION)]
LengthMs = Annotated[int, Field(ge=SHORTEST_SONG_MS, le=LONGEST_SONG_MS)]
Tempo = Annotated[int, Field(ge=SLOWEST_TEMPO, le=FASTEST_TEMPO)]
MusicPrompt = Annotated[str, text(800)]


class Visibility(StrEnum):
    PRIVATE = "private"
    UNLISTED = "unlisted"
    PUBLIC = "public"


class Genre(StrEnum):
    ACOUSTIC = "acoustic"
    AMBIENT = "ambient"
    ANATOLIAN = "anatolian"
    BOSSA_NOVA = "bossa_nova"
    CLASSICAL = "classical"
    ELECTRONIC = "electronic"
    FOLK = "folk"
    FUNK = "funk"
    HIP_HOP = "hip_hop"
    HOUSE = "house"
    INDIE = "indie"
    JAZZ = "jazz"
    LOFI = "lofi"
    POP = "pop"
    ROCK = "rock"
    SOUL = "soul"


class SongWishes(Scores, Input):
    summary: Summary | None = None
    tags: Tags | None = None

    wish: Wish = ""
    instrumental: bool = True
    length_ms: LengthMs = USUAL_SONG_MS


class NewSong(SongWishes):
    request_id: UUID


class SongRequestId(Input):
    request_id: UUID


class ChangedSong(Input):
    title: Title | None = None
    visibility: Visibility | None = None


class SongRequest(Scores, Input):
    summary: Summary | None
    tags: Tags | None

    wish: Annotated[str, text(LONGEST_DESCRIPTION, 0)]
    instrumental: bool

    title_language: Language
    favourite_styles: list[str]
    recent_titles: Annotated[list[Title], Field(max_length=RECENT_TITLES)]


class SongIdea(Input):
    title: Title
    description: Description
    genre: Genre
    tempo: Tempo
    tags: Tags
    prompt: MusicPrompt


class SongPlan(SongIdea):
    result: Literal["plan"]


class RefusalReason(StrEnum):
    ARTIST_NAME = "artist_name"
    HARMFUL_TEXT = "harmful_text"


class Refusal(Input):
    result: Literal["refusal"]

    reason: RefusalReason


type PlanAnswer = Annotated[SongPlan | Refusal, Field(discriminator="result")]
