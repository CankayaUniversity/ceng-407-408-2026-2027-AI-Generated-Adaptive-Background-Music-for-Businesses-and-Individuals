from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field, StringConstraints

from app.core.language import Language
from app.core.schemas import Input, text
from app.songs.schemas import Genre
from app.users.styles import SOUNDS, StyleKind

LONGEST_CROSSFADE_SECONDS = 12
SHORTEST_USERNAME = 3
LONGEST_USERNAME = 30
USERNAME_PATTERN = rf"^[a-z0-9_]{{{SHORTEST_USERNAME},{LONGEST_USERNAME}}}$"

Email = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        to_lower=True,
        min_length=3,
        max_length=254,
        pattern=r"^[!-?A-~]+@[!-?A-~]+$",
    ),
]


class UnknownStyle(ValueError):
    pass


def check_styles(slugs: list[str]) -> list[str]:
    if not SOUNDS.keys() >= set(slugs):
        raise UnknownStyle

    return list(dict.fromkeys(slugs))


PersonName = Annotated[str, text(50)]
Username = Annotated[str, StringConstraints(pattern=USERNAME_PATTERN)]
Bio = Annotated[str, text(300, 0)]
CrossfadeSeconds = Annotated[int, Field(ge=0, le=LONGEST_CROSSFADE_SECONDS)]
StyleSlugs = Annotated[list[str], Field(max_length=30), AfterValidator(check_styles)]


class Role(StrEnum):
    USER = "user"
    MODERATOR = "moderator"
    ADMIN = "admin"


MODERATOR_ROLES = frozenset({Role.MODERATOR, Role.ADMIN})


class VenueType(StrEnum):
    CAFE = "cafe"
    RESTAURANT = "restaurant"
    BAR = "bar"
    SHOP = "shop"
    GYM = "gym"
    HOTEL = "hotel"
    OFFICE = "office"
    HOME = "home"


class TermsVersion(StrEnum):
    CURRENT = "2026-12-25"


class Preferences(BaseModel):
    keeps_history: bool
    plays_similar_songs: bool
    tells_about_followers: bool
    crossfade_seconds: CrossfadeSeconds
    allows_photos: bool


class ChangedPreferences(Input):
    keeps_history: bool | None = None
    plays_similar_songs: bool | None = None
    tells_about_followers: bool | None = None
    crossfade_seconds: CrossfadeSeconds | None = None
    allows_photos: bool | None = None


class Me(BaseModel):
    id: UUID
    email: str
    username: str
    name: str
    role: Role
    admin_door: str | None
    bio: str
    picture: str | None
    venue_type: VenueType | None
    favourite_styles: list[str]
    language: Language
    preferences: Preferences
    has_accepted_terms: bool
    has_finished_onboarding: bool


class ChangedMe(Input):
    name: PersonName | None = None
    username: Username | None = None
    bio: Bio | None = None
    venue_type: VenueType | None = None
    favourite_styles: StyleSlugs | None = None
    language: Language | None = None
    preferences: ChangedPreferences | None = None
    accepted_terms: TermsVersion | None = None
    has_finished_onboarding: Literal[True] | None = None


class UsernameAnswer(BaseModel):
    is_free: bool


class Style(BaseModel):
    slug: str
    name: str
    kind: StyleKind


class Maker(BaseModel):
    username: str
    name: str
    picture: str | None


class PersonCard(Maker):
    venue_type: VenueType | None
    is_me: bool
    is_followed: bool


class Profile(PersonCard):
    bio: str
    favourite_genres: list[Genre]
    song_count: int
    playlist_count: int
    follower_count: int
    following_count: int
