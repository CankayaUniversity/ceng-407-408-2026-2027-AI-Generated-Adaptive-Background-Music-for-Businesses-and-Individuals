from concurrent.futures import ThreadPoolExecutor

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.language import Language
from app.users.models import User, UserStyle
from app.users.schemas import Role
from app.users.service import (
    end_photo_consents,
    find_picture_address,
    lock_person,
    make_maker,
    make_me,
)
from tests.samples import add_user, change_user, count_waiting_connections, wait_until

pytestmark = pytest.mark.usefixtures("empty_database")


def find_user(user: User) -> User:
    with Session(engine) as session:
        return session.get_one(User, user.id)


def test_people_with_the_same_name_get_different_usernames() -> None:
    usernames = [add_user(name="Kule Kahve").username for _ in range(3)]

    assert usernames == ["kule_kahve", "kule_kahve_2", "kule_kahve_3"]


def test_people_with_the_same_name_can_sign_up_at_the_same_time() -> None:
    with ThreadPoolExecutor(max_workers=8) as threads:
        users = list(threads.map(lambda _: add_user(name="Kule Kahve"), range(8)))

    assert len({user.username for user in users}) == 8


def test_a_new_user_starts_with_the_usual_choices() -> None:
    user = find_user(add_user())

    assert user.role is Role.USER
    assert user.language is Language.ENGLISH
    assert user.block_reason is None

    with Session(engine) as session:
        me = make_me(session, session.merge(user))

    assert me.preferences.model_dump() == {
        "keeps_history": True,
        "plays_similar_songs": True,
        "tells_about_followers": True,
        "crossfade_seconds": 0,
        "allows_photos": False,
    }
    assert (me.bio, me.picture, me.venue_type) == ("", None, None)
    assert not me.has_finished_onboarding


@pytest.mark.parametrize(
    "values",
    [
        {"email": "Someone@example.com"},
        {"username": "Kule"},
        {"username": "ab"},
        {"username": "a" * 31},
        {"username": "kule-kahve"},
        {"crossfade_seconds": 13},
        {"crossfade_seconds": -1},
    ],
)
def test_the_database_refuses_a_wrong_user(values: dict[str, object]) -> None:
    user = add_user()

    with pytest.raises(IntegrityError):
        change_user(user, **values)


@pytest.mark.parametrize("column", ["email", "username"])
def test_the_database_refuses_the_same_value_two_times(column: str) -> None:
    first, second = add_user(), add_user()

    with pytest.raises(IntegrityError):
        change_user(second, **{column: getattr(first, column)})


def test_a_new_picture_has_a_new_address_that_does_not_show_the_file() -> None:
    user = add_user()
    change_user(user, picture_file="first-file")
    first = find_picture_address(find_user(user))
    change_user(user, picture_file="second-file")
    second = find_picture_address(find_user(user))

    assert first is not None
    assert first.startswith("/api/users/kule_kahve/picture?version=")
    assert first != second
    assert "file" not in f"{first}{second}"
    assert make_maker(find_user(user)).picture == second


def test_the_styles_of_a_user_go_with_the_user() -> None:
    user = add_user()

    with Session(engine) as session:
        found = session.get_one(User, user.id)
        found.styles = [UserStyle(slug="jazz"), UserStyle(slug="bossa_nova")]
        session.commit()

        assert make_me(session, found).favourite_styles == ["bossa_nova", "jazz"]

        found.styles = [UserStyle(slug="jazz")]
        session.commit()

        assert make_me(session, found).favourite_styles == ["jazz"]

        session.execute(sa.delete(User).where(User.id == user.id))

        assert session.scalars(sa.select(UserStyle)).all() == []


def end_consents() -> None:
    with Session(engine) as session, session.begin():
        end_photo_consents(session)


def test_the_consents_end_in_the_order_of_the_ids() -> None:
    first, second = add_user(), add_user()

    for user in (second, first):
        change_user(user, allows_photos=True)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            lock_person(session, first.id)
            done = threads.submit(end_consents)
            wait_until(lambda: count_waiting_connections() == 1)

            session.get_one(User, second.id, with_for_update={"nowait": True})

        done.result(10)

    assert [find_user(user).allows_photos for user in (first, second)] == [False, False]
