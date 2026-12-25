import re
from collections.abc import Collection, Sequence

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.users.models import Follow, User
from app.users.schemas import USERNAME_PATTERN, PersonCard
from app.users.service import make_maker


def select_people() -> sa.Select[User]:
    return sa.select(User).where(User.block_reason.is_(None))


def find_person(session: Session, username: str) -> User:
    if re.fullmatch(USERNAME_PATTERN, username) is None:
        raise NotFound

    person = session.scalar(select_people().where(User.username == username))

    if person is None:
        raise NotFound

    return person


def find_followed_people(
    session: Session, viewer: User | None, people_ids: Collection[int]
) -> set[int]:
    if viewer is None:
        return set()

    return set(
        session.scalars(
            sa.select(Follow.followed_id).where(
                Follow.follower_id == viewer.id, Follow.followed_id.in_(people_ids)
            )
        )
    )


def make_person_cards(
    session: Session, people: Sequence[User], viewer: User | None
) -> list[PersonCard]:
    followed_people = find_followed_people(session, viewer, {person.id for person in people})

    return [
        PersonCard(
            **make_maker(person).model_dump(),
            venue_type=person.venue_type,
            is_me=viewer is not None and person.id == viewer.id,
            is_followed=person.id in followed_people,
        )
        for person in people
    ]
