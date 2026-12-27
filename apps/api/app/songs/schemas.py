from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field

from app.core.language import Language
from app.core.schemas import Input, text
from app.moods.schemas import PlaceName, Scores, Summary, Tags

SHORTEST_SONG_MS = 30_000
LONGEST_SONG_MS = 300_000
USUAL_SONG_MS = 120_000
SLOWEST_TEMPO = 40
FASTEST_TEMPO = 220
RECENT_SONGS = 20

LONGEST_DESCRIPTION = 800
LONGEST_LISTENER_DESCRIPTION = 240

MS_FOR_A_SECTION = 30_000
FEWEST_SECTIONS = 3
MOST_SECTIONS = 8
MOST_SUPPORTING_PLAYERS = 4

Wish = Annotated[str, text(200, 0)]
Title = Annotated[str, text(60)]
Description = Annotated[str, text(LONGEST_DESCRIPTION)]
LengthMs = Annotated[int, Field(ge=SHORTEST_SONG_MS, le=LONGEST_SONG_MS)]
Tempo = Annotated[int, Field(ge=SLOWEST_TEMPO, le=FASTEST_TEMPO)]
Sections = Annotated[int, Field(ge=FEWEST_SECTIONS, le=MOST_SECTIONS)]
RecipeName = Annotated[str, text(60)]
Instrument = Annotated[str, text(60)]
Detail = Annotated[str, text(240)]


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
    place: PlaceName | None = None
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


class DrawnRecipe(Input):
    name: RecipeName
    genre: Genre
    tempo: Tempo
    rhythm: str
    harmony: str
    leads: list[str]
    core: list[str]
    support: list[str]
    sound: str
    avoid: list[str]


class RecentSong(Input):
    title: str
    genre: Genre | None
    recipe: str | None
    lead: str | None


class PresentSong(Input):
    description: str
    genre: Genre
    tempo: Tempo
    recipe: str | None
    arrangement: Annotated[str, Field(validation_alias="prompt")]


class SongChange(Input):
    present_song: PresentSong
    new_description: Description


class Direction(Input):
    start: str
    turn: str
    end: str
    title: str
    view: str


class Room(Scores, Input):
    place: PlaceName | None
    summary: Summary | None
    tags: Tags | None

    favourite_styles: list[str]


class SongRequest(Room):
    wish: Annotated[str, text(LONGEST_DESCRIPTION, 0)]
    instrumental: bool

    title_language: Language

    recipes: list[DrawnRecipe]
    sections: Sections
    recent_songs: Annotated[list[RecentSong], Field(max_length=RECENT_SONGS)]

    direction: Direction | None = None
    change: SongChange | None = None
    last_problem: str | None = None


class Part(Input):
    playing: Detail
    instrument: Instrument


class Arrangement(Input):
    genre: Genre
    recipe: RecipeName | None
    style: Annotated[str, text(100)]
    tempo: Tempo

    mood: Detail
    rhythm: Detail
    harmony: Detail

    lead: Part
    support: Annotated[list[Part], Field(max_length=MOST_SUPPORTING_PLAYERS)]
    voice: Detail | None

    sound: Detail
    course: Annotated[list[Detail], Field(min_length=FEWEST_SECTIONS, max_length=MOST_SECTIONS)]
    avoid: Annotated[list[Annotated[str, text(80)]], Field(min_length=3, max_length=5)]


class ListenerWords(Input):
    title: Title
    description: Annotated[str, text(LONGEST_LISTENER_DESCRIPTION)]
    tags: Tags


class SongIdea(Input):
    arrangement: Arrangement
    listener: ListenerWords


class PlanResult(Input):
    result: Literal["plan"]


class SongPlan(SongIdea, PlanResult):
    pass


class RefusalReason(StrEnum):
    ARTIST_NAME = "artist_name"
    HARMFUL_TEXT = "harmful_text"


class Refusal(Input):
    result: Literal["refusal"]

    reason: RefusalReason


type PlanAnswer = Annotated[SongPlan | Refusal, Field(discriminator="result")]
