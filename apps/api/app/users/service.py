from collections.abc import Collection, Sequence
from dataclasses import asdict, dataclass
from datetime import date
from hashlib import sha256
from itertools import count

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.door import find_door_for
from app.core.errors import NotFound
from app.core.language import TEXTS, Language
from app.songs.schemas import Genre
from app.users.models import User, UserStyle
from app.users.schemas import Maker, Me, Preferences, Role, Style, TermsVersion
from app.users.styles import ARTISTS, StyleKind
from app.users.usernames import make_username

VERSION_LENGTH = 8
CURRENT_TERMS = date.fromisoformat(TermsVersion.CURRENT)


@dataclass(frozen=True)
class NewUser:
    email: str
    name: str
    password_hash: str
    language: Language
    role: Role = Role.USER
    accepted_terms: date | None = None


def create_user(session: Session, new_user: NewUser) -> User:
    numbers = count(1)

    while True:
        username = make_username(new_user.name, next(numbers))

        user: User | None = session.scalar(
            postgresql.insert(User)
            .values(
                **asdict(new_user),
                username=username,
                accepted_terms_at=sa.func.now() if new_user.accepted_terms is not None else None,
            )
            .on_conflict_do_nothing(index_elements=[User.username])
            .returning(User)
        )

        if user is not None:
            return user


def end_photo_consents(session: Session) -> None:
    people = sa.select(User.id).where(User.allows_photos).order_by(User.id)

    session.execute(people.with_for_update(key_share=True))
    session.execute(sa.update(User).where(User.allows_photos).values(allows_photos=False))


def lock_person(session: Session, user_id: int) -> User:
    user = session.scalar(
        sa.select(User)
        .where(User.id == user_id)
        .with_for_update(key_share=True)
        .execution_options(populate_existing=True)
    )

    if user is None:
        raise NotFound

    return user


def find_chosen_styles(session: Session, user_id: int) -> Sequence[str]:
    chosen = sa.select(UserStyle.slug).where(UserStyle.user_id == user_id).order_by(UserStyle.slug)

    return session.scalars(chosen).all()


def find_picture_address(user: User) -> str | None:
    if user.picture_file is None:
        return None

    version = sha256(user.picture_file.encode()).hexdigest()[:VERSION_LENGTH]

    return f"/api/users/{user.username}/picture?version={version}"


def make_maker(user: User) -> Maker:
    return Maker(username=user.username, name=user.name, picture=find_picture_address(user))


def find_makers(session: Session, user_ids: Collection[int]) -> dict[int, Maker]:
    users = session.scalars(sa.select(User).where(User.id.in_(user_ids)))

    return {user.id: make_maker(user) for user in users}


def make_me(session: Session, user: User) -> Me:
    return Me(
        id=user.public_id,
        email=user.email,
        username=user.username,
        name=user.name,
        role=user.role,
        admin_door=find_door_for(session, user),
        bio=user.bio,
        picture=find_picture_address(user),
        venue_type=user.venue_type,
        favourite_styles=[style.slug for style in user.styles],
        language=user.language,
        preferences=Preferences.model_validate(user, from_attributes=True),
        has_accepted_terms=user.accepted_terms == CURRENT_TERMS,
        has_finished_onboarding=user.finished_onboarding_at is not None,
    )


def make_styles(language: Language) -> list[Style]:
    names = TEXTS[language]["genres"]

    genres = [Style(slug=genre, name=names[genre], kind=StyleKind.GENRE) for genre in Genre]
    artists = [
        Style(slug=slug, name=artist.name, kind=StyleKind.ARTIST)
        for slug, artist in ARTISTS.items()
    ]

    return genres + artists
