import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.errors import WrongInput
from app.core.pages import Page, read_page
from app.notifications.schemas import NotificationKind
from app.notifications.service import notify_once_a_day
from app.users.models import Follow, User
from app.users.people import find_person, make_person_cards, select_people
from app.users.schemas import PersonCard

NEWEST_FOLLOW = (Follow.created_at, User.id)


def select_followers(person: User) -> sa.Select[User]:
    return (
        select_people()
        .join(Follow, Follow.follower_id == User.id)
        .where(Follow.followed_id == person.id)
    )


def select_followed_people(person: User) -> sa.Select[User]:
    return (
        select_people()
        .join(Follow, Follow.followed_id == User.id)
        .where(Follow.follower_id == person.id)
    )


def read_people(
    session: Session, viewer: User, query: sa.Select[User], cursor: str | None
) -> Page[PersonCard]:
    return read_page(
        session,
        query,
        NEWEST_FOLLOW,
        cursor,
        lambda people: make_person_cards(session, people, viewer),
    )


def read_followers(
    session: Session, viewer: User, username: str, cursor: str | None
) -> Page[PersonCard]:
    return read_people(session, viewer, select_followers(find_person(session, username)), cursor)


def read_followed_people(
    session: Session, viewer: User, username: str, cursor: str | None
) -> Page[PersonCard]:
    return read_people(
        session, viewer, select_followed_people(find_person(session, username)), cursor
    )


def add_follow(session: Session, user: User, person: User) -> bool:
    new_follow = session.scalar(
        postgresql.insert(Follow)
        .values(follower_id=user.id, followed_id=person.id)
        .on_conflict_do_nothing()
        .returning(Follow.followed_id)
    )

    return new_follow is not None


def follow(session: Session, user: User, username: str) -> None:
    person = find_person(session, username)

    if person.id == user.id:
        raise WrongInput

    if add_follow(session, user, person) and person.tells_about_followers:
        notify_once_a_day(session, person.id, NotificationKind.NEW_FOLLOWER, person_id=user.id)

    session.commit()


def unfollow(session: Session, user: User, username: str) -> None:
    person = find_person(session, username)

    session.execute(
        sa.delete(Follow).where(Follow.follower_id == user.id, Follow.followed_id == person.id)
    )
    session.commit()
