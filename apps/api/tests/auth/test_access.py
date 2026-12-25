from datetime import UTC, datetime, timedelta
from typing import Annotated

import pytest
import sqlalchemy as sa
from fastapi import Depends
from httpx2 import Response

from app.auth import access
from app.auth.access import Admin, Moderator, SignedIn, visitor
from app.auth.models import LoginSession
from app.core.api import Api
from app.core.database import engine
from app.core.limits import Limit
from app.users.models import User
from tests.samples import change_user, sign_in, visit

THREE_VISITS = Limit(name="example", attempts=3, period=timedelta(minutes=1))

api = Api()


@api.get("/signed-in")
def read_as_user(user: SignedIn) -> str:
    return user.name


@api.get("/moderator")
def read_as_moderator(user: Moderator) -> str:
    return user.name


@api.get("/admin")
def read_as_admin(user: Admin) -> str:
    return user.name


@api.get("/visitor")
def read_as_visitor(user: Annotated[User | None, Depends(visitor(THREE_VISITS))]) -> str | None:
    return None if user is None else user.name


def ask(path: str, user: User | None = None) -> Response:
    client = visit(api=api) if user is None else sign_in(user, api)

    return client.get(path)


def change_sessions(**values: object) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(LoginSession).values(values))


def read_end_of_session() -> datetime:
    with engine.connect() as connection:
        return connection.scalars(sa.select(LoginSession.ends_at)).one()


@pytest.mark.parametrize(
    ("path", "statuses"),
    [
        ("/signed-in", [401, 200, 200, 200]),
        ("/moderator", [401, 403, 200, 200]),
        ("/admin", [401, 403, 403, 200]),
    ],
)
def test_each_role_can_do_only_its_own_work(
    user: User, moderator: User, admin: User, path: str, statuses: list[int]
) -> None:
    people = [None, user, moderator, admin]

    assert [ask(path, person).status_code for person in people] == statuses


def test_a_visitor_is_a_user_or_nobody(user: User) -> None:
    assert ask("/visitor").json() is None
    assert ask("/visitor", user).json() == user.name


def test_visits_have_a_limit(user: User) -> None:
    assert [ask("/visitor").status_code for _ in range(3)] == [200] * 3
    assert ask("/visitor", user).status_code == 429


@pytest.mark.parametrize("path", ["/signed-in", "/moderator", "/admin", "/visitor"])
def test_a_blocked_person_sees_the_reason_from_the_next_request_on(admin: User, path: str) -> None:
    client = sign_in(admin, api)

    assert client.get(path).status_code == 200

    change_user(admin, block_reason="Too much {spam}")

    refused = client.get(path)

    assert refused.status_code == 403
    assert refused.json()["code"] == "blocked"
    assert "Too much {spam}" in refused.json()["message"]

    change_user(admin, block_reason=None)

    assert client.get(path).status_code == 200


def test_a_lost_role_counts_from_the_next_request_on(admin: User) -> None:
    client = sign_in(admin, api)

    change_user(admin, role="user")

    assert client.get("/admin").json()["code"] == "not_allowed"


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize("token", ["", "wrong", "a" * 5000])
def test_a_wrong_cookie_is_nobody(token: str) -> None:
    client = visit(token, api=api)

    assert client.get("/signed-in").status_code == 401
    assert client.get("/visitor").json() is None


def test_a_person_who_leaves_during_the_request_is_nobody(
    user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def leave(*_: object) -> None:
        with engine.begin() as connection:
            connection.execute(sa.delete(User).where(User.id == user.id))

    monkeypatch.setattr(access, "renew_session", leave)

    assert ask("/signed-in", user).status_code == 401


def test_a_session_ends(user: User) -> None:
    client = sign_in(user, api)

    change_sessions(ends_at=datetime.now(UTC))

    assert client.get("/signed-in").status_code == 401


def test_a_session_gets_thirty_new_days_with_use(user: User) -> None:
    client = sign_in(user, api)
    token = client.cookies["session"]
    now = datetime.now(UTC)
    change_sessions(last_used_at=now - timedelta(hours=1), ends_at=now + timedelta(days=1))

    renewed = client.get("/signed-in")

    assert f"session={token}; " in renewed.headers["Set-Cookie"]
    assert "Max-Age=2592000" in renewed.headers["Set-Cookie"]
    assert timedelta(days=29) < read_end_of_session() - now < timedelta(days=31)


def test_a_session_is_not_written_with_each_request(user: User) -> None:
    client = sign_in(user, api)
    end = read_end_of_session()

    assert "Set-Cookie" not in client.get("/signed-in").headers
    assert read_end_of_session() == end
