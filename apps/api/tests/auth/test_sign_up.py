from collections.abc import Callable

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.auth.models import EmailLink, LinkKind
from app.auth.passwords import COMMON_PASSWORDS
from app.auth.schemas import SHORTEST_PASSWORD
from app.core.database import engine
from app.users.models import User
from app.users.schemas import Role, TermsVersion
from tests.auth.samples import EMAIL, NEW_WORDS, add_token
from tests.samples import SampleMailSender, visit, write_site_choices

PATH = "/api/auth/sign-up"

pytestmark = pytest.mark.usefixtures("empty_database")


@pytest.fixture
def open_sign_up(mail_sender: SampleMailSender) -> SampleMailSender:
    write_site_choices(sign_up_is_open=True)

    return mail_sender


def ask_for_link(client: TestClient, email: str = EMAIL) -> Response:
    return client.post("/api/auth/sign-up-links", json={"email": email})


def open_link(client: TestClient, token: str) -> Response:
    return client.post("/api/auth/sign-up-links/open", json={"token": token})


def sign_up(client: TestClient, token: str, **changes: object) -> Response:
    account = {
        "token": token,
        "name": "Kule Kahve",
        "password": NEW_WORDS,
        "is_adult": True,
        "accepted_terms": TermsVersion.CURRENT,
    }

    return client.post(PATH, json=account | changes)


def count(row: type[User | EmailLink]) -> int:
    with Session(engine) as session:
        return session.scalars(sa.select(sa.func.count()).select_from(row)).one()


def test_a_visitor_signs_up_with_the_link_of_the_email(
    client: TestClient, open_sign_up: SampleMailSender, run_waiting_tasks: Callable[[], None]
) -> None:
    client.cookies["language"] = "en"

    assert ask_for_link(client, f" {EMAIL.upper()}").status_code == 204

    run_waiting_tasks()

    [mail] = open_sign_up.mails
    token = mail.text.partition("#")[2].split()[0]

    assert mail.recipient == EMAIL
    assert open_link(client, token).json() == {"email": EMAIL}

    answer = sign_up(client, token)

    assert answer.status_code == 201
    assert answer.json() == client.get("/api/users/me").json()
    assert (answer.json()["email"], answer.json()["role"]) == (EMAIL, "user")
    assert answer.json()["language"] == "en"
    assert answer.json()["has_accepted_terms"]
    assert not answer.json()["has_finished_onboarding"]

    assert sign_up(client, token).json()["code"] == "link_ended"
    assert open_link(client, token).status_code == 410


@pytest.mark.parametrize("role", Role)
def test_an_invitation_works_when_the_sign_up_is_closed(client: TestClient, role: Role) -> None:
    token = add_token(LinkKind.SIGN_UP, role=role)

    assert open_link(client, token).json() == {"email": EMAIL}
    assert sign_up(client, token).json()["role"] == role


@pytest.mark.usefixtures("mail_sender")
def test_a_closed_sign_up_gives_no_link(client: TestClient) -> None:
    refused = ask_for_link(client)

    assert refused.status_code == 403
    assert refused.json()["code"] == "sign_up_closed"
    assert client.get("/api/auth/options").json() == {"sign_up_is_open": False}
    assert count(EmailLink) == 0


@pytest.mark.usefixtures("open_sign_up")
def test_a_link_of_a_visitor_stops_when_the_sign_up_closes(client: TestClient) -> None:
    token = add_token(LinkKind.SIGN_UP)

    assert client.get("/api/auth/options").json() == {"sign_up_is_open": True}
    assert open_link(client, token).status_code == 200

    write_site_choices(sign_up_is_open=False)

    assert open_link(client, token).json()["code"] == "sign_up_closed"
    assert sign_up(client, token).json()["code"] == "sign_up_closed"
    assert count(User) == 0

    write_site_choices(sign_up_is_open=True)

    assert sign_up(client, token).status_code == 201


@pytest.mark.usefixtures("open_sign_up")
def test_a_known_and_an_unknown_email_get_the_same_answer(user: User) -> None:
    known, unknown = ask_for_link(visit(), user.email), ask_for_link(visit(), EMAIL)

    assert known.status_code == unknown.status_code == 204
    assert known.content == unknown.content
    assert set(known.headers) == set(unknown.headers)


def test_without_a_mail_account_nobody_gets_a_link(client: TestClient, user: User) -> None:
    write_site_choices(sign_up_is_open=True)

    for email in (user.email, EMAIL):
        refused = ask_for_link(client, email)

        assert refused.status_code == 503
        assert refused.json()["code"] == "not_available"

    assert count(EmailLink) == 0


@pytest.mark.usefixtures("open_sign_up")
def test_an_email_gets_three_links_in_an_hour_from_all_addresses() -> None:
    clients = [visit(address=f"203.0.113.{number}") for number in range(4)]

    assert [ask_for_link(client).status_code for client in clients] == [204, 204, 204, 429]


@pytest.mark.usefixtures("open_sign_up")
def test_an_address_gets_three_links_in_an_hour(client: TestClient) -> None:
    emails = [f"person{number}@example.com" for number in range(4)]

    assert [ask_for_link(client, email).status_code for email in emails] == [204, 204, 204, 429]


def test_an_address_signs_up_five_times_in_an_hour(client: TestClient) -> None:
    answers = [sign_up(client, "0" * 96).status_code for _ in range(6)]

    assert answers == [410] * 5 + [429]


def test_a_link_makes_no_second_account(client: TestClient, user: User) -> None:
    token = add_token(LinkKind.SIGN_UP, user.email, Role.ADMIN)

    assert open_link(client, token).json()["code"] == "link_ended"
    assert sign_up(client, token).json()["code"] == "link_ended"
    assert count(User) == 1


def test_an_unversioned_signup_does_not_claim_the_current_terms(client: TestClient) -> None:
    account = {
        "token": add_token(LinkKind.SIGN_UP, role=Role.USER),
        "name": "Kule Kahve",
        "password": NEW_WORDS,
        "is_adult": True,
    }

    assert client.post(PATH, json=account).status_code == 422
    answer = client.post(PATH, json=account | {"accepts_terms": True})

    assert answer.status_code == 201
    assert not answer.json()["has_accepted_terms"]


def test_a_link_for_a_new_password_makes_no_account(client: TestClient) -> None:
    assert sign_up(client, add_token(LinkKind.RESET)).json()["code"] == "link_ended"
    assert count(User) == 0


@pytest.mark.parametrize(
    "changes",
    [
        {"is_adult": False},
        {"accepted_terms": True},
        {"accepts_terms": True},
        {"accepts_terms": False},
        {"accepted_terms": "2026-12-24"},
        {"is_adult": None},
        {"password": "a" * 9},
        {"password": "a" * 201},
        {"name": " "},
        {"name": "a" * 51},
        {"role": "admin"},
        {"email": "other@example.com"},
    ],
)
def test_a_wrong_entry_makes_no_account(client: TestClient, changes: dict[str, object]) -> None:
    token = add_token(LinkKind.SIGN_UP, role=Role.USER)

    assert sign_up(client, token, **changes).status_code == 422
    assert count(User) == 0


def test_a_common_password_is_refused_and_the_link_still_works(client: TestClient) -> None:
    token = add_token(LinkKind.SIGN_UP, role=Role.USER)

    common = {"password": "Galatasaray1905"}

    refused = sign_up(client, token, **common)

    assert refused.status_code == 422
    assert refused.json()["code"] == "common_password"
    assert sign_up(client, token).status_code == 201


def test_the_list_has_only_passwords_that_are_long_enough() -> None:
    assert COMMON_PASSWORDS
    assert [password for password in COMMON_PASSWORDS if len(password) < SHORTEST_PASSWORD] == []
    assert {password.lower() for password in COMMON_PASSWORDS} == COMMON_PASSWORDS
