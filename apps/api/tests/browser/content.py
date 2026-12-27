from pathlib import Path
from uuid import NAMESPACE_URL, UUID, uuid5

from pydantic import BaseModel

from app.core.language import Language
from app.moods.schemas import Activity, MoodSource
from app.songs.schemas import Genre, Visibility
from app.users.schemas import Role, VenueType


class SamplePerson(BaseModel):
    key: str
    username: str
    name: str
    role: Role = Role.USER
    language: Language = Language.TURKISH
    venue_type: VenueType | None = None
    bio: str = ""
    favourite_styles: list[str] = []
    has_finished_onboarding: bool = True


class SampleSong(BaseModel):
    maker: str
    title: str
    genre: Genre
    tempo: int
    mood: tuple[float, float, float]
    seconds: int
    tags: list[str]
    description: str
    visibility: Visibility = Visibility.PUBLIC


class SamplePlaylist(BaseModel):
    maker: str
    title: str
    visibility: Visibility
    songs: list[str]
    description: str


class SampleMood(BaseModel):
    place: str | None
    name: str
    summary: str
    tags: list[str]
    mood: tuple[float, float, float]
    source: MoodSource
    activity: Activity


class Content(BaseModel):
    people: list[SamplePerson]
    songs: list[SampleSong]
    songs_of_kule: list[SampleSong]
    playlists: list[SamplePlaylist]
    moods_of_kule: list[SampleMood]
    wish_that_failed: str
    complaint: str
    question: str


CONTENT = Content.model_validate_json((Path(__file__).parent / "content.json").read_bytes())


def make_id(name: str) -> UUID:
    return uuid5(NAMESPACE_URL, name)
