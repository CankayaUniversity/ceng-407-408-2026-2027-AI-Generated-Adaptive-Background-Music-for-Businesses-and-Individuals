import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.users.models import Follow, User
from tests.samples import save


def find_follows() -> list[tuple[int, int]]:
    with Session(engine) as session:
        follows = session.scalars(sa.select(Follow))

        return [(follow.follower_id, follow.followed_id) for follow in follows]


def test_two_people_can_follow_each_other(user: User, other_user: User) -> None:
    first = save(Follow(follower_id=user.id, followed_id=other_user.id))
    save(Follow(follower_id=other_user.id, followed_id=user.id))

    assert first.created_at.tzinfo is not None
    assert sorted(find_follows()) == sorted([(user.id, other_user.id), (other_user.id, user.id)])


def test_nobody_follows_the_same_person_two_times(user: User, other_user: User) -> None:
    save(Follow(follower_id=user.id, followed_id=other_user.id))

    with pytest.raises(IntegrityError):
        save(Follow(follower_id=user.id, followed_id=other_user.id))


def test_nobody_follows_himself_or_herself(user: User) -> None:
    with pytest.raises(IntegrityError):
        save(Follow(follower_id=user.id, followed_id=user.id))


def test_a_deleted_person_follows_nobody_and_has_no_followers(user: User, other_user: User) -> None:
    save(Follow(follower_id=user.id, followed_id=other_user.id))
    save(Follow(follower_id=other_user.id, followed_id=user.id))

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == user.id))

    assert find_follows() == []
