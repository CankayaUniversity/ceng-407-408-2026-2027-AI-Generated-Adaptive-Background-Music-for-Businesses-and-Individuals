from time import perf_counter

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response

from app.auth.models import LoginSession
from app.core.database import engine
from app.users.models import User
from tests.samples import WORDS_TO_LOG_IN, change_user, sign_in, visit

FIREFOX_ON_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Gecko/20100101 Firefox/150.0"


def log_in(
    client: TestClient, email: str, password: str = WORDS_TO_LOG_IN, **fields: str
) -> Response:
    return client.post("/api/auth/login", json={"email": email, "password": password} | fields)


def read_sessions() -> list[sa.Row[bytes, str | None, str | None]]:
    query = sa.select(LoginSession.token_hash, LoginSession.browser, LoginSession.system)

    with engine.connect() as connection:
        return list(connection.execute(query))


def test_a_person_logs_in_and_out(client: TestClient, user: User) -> None:
    client.headers["User-Agent"] = FIREFOX_ON_WINDOWS

    answer = log_in(client, f"  {user.email.upper()} ")

    assert answer.status_code == 200
    assert answer.json() == client.get("/api/users/me").json()

    old_token = client.cookies["session"]
    [(token_hash, browser, system)] = read_sessions()

    assert (browser, system) == ("Firefox", "Windows")
    assert old_token.encode() not in token_hash

    ended = client.post("/api/auth/logout")

    assert ended.status_code == 204
    assert "session" not in client.cookies
    assert read_sessions() == []
    assert visit(old_token).get("/api/users/me").status_code == 401


def test_the_cookie_is_hidden_from_scripts_and_from_other_sites(
    client: TestClient, user: User
) -> None:
    cookie = log_in(client, user.email).headers["Set-Cookie"]

    assert set(cookie.split("; ")[1:]) == {
        "HttpOnly",
        "Max-Age=2592000",
        "Path=/",
        "SameSite=lax",
        "Secure",
    }


def test_the_other_devices_stay_signed_in(client: TestClient, user: User) -> None:
    other_device = sign_in(user)
    log_in(client, user.email)

    client.post("/api/auth/logout")

    assert other_device.get("/api/users/me").status_code == 200


def test_a_known_and_an_unknown_email_get_the_same_answer(client: TestClient, user: User) -> None:
    known = log_in(client, user.email, "a wrong password")
    unknown = log_in(client, "nobody@example.com", "a wrong password")

    assert known.status_code == unknown.status_code == 401
    assert known.json() == unknown.json()
    assert known.json()["code"] == "wrong_login"
    assert set(known.headers) == set(unknown.headers)
    assert read_sessions() == []


def measure_login(client: TestClient, email: str) -> float:
    start = perf_counter()
    log_in(client, email, "a wrong password")

    return perf_counter() - start


def test_a_known_and_an_unknown_email_take_the_same_time(client: TestClient, user: User) -> None:
    known = min(measure_login(client, user.email) for _ in range(4))
    unknown = min(measure_login(client, "nobody@example.com") for _ in range(4))

    assert 0.5 < known / unknown < 2


def test_a_blocked_person_sees_the_reason_only_with_the_right_password(
    client: TestClient, user: User
) -> None:
    change_user(user, block_reason="Spam")

    assert log_in(client, user.email, "a wrong password").json()["code"] == "wrong_login"

    refused = log_in(client, user.email)

    assert refused.status_code == 403
    assert "Spam" in refused.json()["message"]
    assert read_sessions() == []


def test_an_account_has_ten_attempts_from_all_addresses(user: User, other_user: User) -> None:
    for number in range(10):
        log_in(visit(address=f"203.0.113.{number}"), user.email, "a wrong password")

    new_address = visit(address="203.0.113.99")

    assert log_in(new_address, user.email.upper()).status_code == 429
    assert log_in(new_address, other_user.email).status_code == 200


def test_an_address_has_ten_attempts_for_all_accounts(client: TestClient, user: User) -> None:
    for number in range(10):
        log_in(client, f"person{number}@example.com")

    assert log_in(client, user.email).status_code == 429
    assert log_in(visit(address="203.0.113.99"), user.email).status_code == 200


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize(
    "changes",
    [
        {"email": "nobody"},
        {"email": "çay@example.com"},
        {"email": "a b@example.com"},
        {"email": "a@example.com\nBcc: b@example.com"},
        {"email": f"{'a' * 250}@example.com"},
        {"password": ""},
        {"password": "a" * 201},
        {"role": "admin"},
    ],
)
def test_a_wrong_entry_is_refused(client: TestClient, changes: dict[str, str]) -> None:
    fields = {"email": "someone@example.com", "password": "a password"} | changes

    assert client.post("/api/auth/login", json=fields).status_code == 422


def test_another_site_cannot_log_a_person_in(client: TestClient, user: User) -> None:
    client.headers["Sec-Fetch-Site"] = "cross-site"

    assert log_in(client, user.email).json()["code"] == "other_origin"


def test_only_a_signed_in_person_can_log_out(client: TestClient) -> None:
    assert client.post("/api/auth/logout").status_code == 401
