import re
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from typing import Any
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response

from app.admin import mail
from app.auth import invite_admin
from app.auth.models import LinkKind
from app.clients.mail import MailRefused, MailUnavailable
from app.core.database import engine
from app.users.models import User
from app.users.schemas import Role, TermsVersion
from tests.admin.samples import find_actions
from tests.auth.samples import EMAIL, NEW_WORDS, add_token
from tests.samples import (
    WORDS_TO_LOG_IN,
    SampleMailSender,
    add_user,
    count_waiting_connections,
    sign_in,
    visit,
    wait_until,
)

SITE = {
    "sign_up_is_open": True,
    "web_address": "https://music.example.com",
    "songs_each_day": 3,
    "operator": "A small student team",
    "contact_email": "team@example.com",
}

MAIL_ACCOUNT = {
    "server": "smtp.example.com",
    "port": 587,
    "security": "starttls",
    "sender": "music@example.com",
    "username": "music",
}

ROUTES = [
    ("GET", "/api/admin/site", None),
    ("PUT", "/api/admin/site", SITE),
    ("GET", "/api/admin/mail", None),
    ("PUT", "/api/admin/mail", MAIL_ACCOUNT),
    ("POST", "/api/admin/mail/test", None),
    ("GET", "/api/admin/invitations", None),
    ("POST", "/api/admin/invitations", {"email": EMAIL}),
    ("DELETE", f"/api/admin/invitations/{uuid4()}", None),
]


@pytest.mark.parametrize(("method", "path", "body"), ROUTES)
def test_only_an_admin_opens_the_admin_area(
    user: User, moderator: User, method: str, path: str, body: dict[str, object] | None
) -> None:
    answers = [
        client.request(method, path, json=body)
        for client in (visit(), sign_in(user), sign_in(moderator))
    ]

    assert [answer.status_code for answer in answers] == [401, 403, 403]
    assert find_actions() == []


def test_an_admin_changes_the_choices_for_the_site(admin: User) -> None:
    client = sign_in(admin)

    assert client.get("/api/admin/site").json()["songs_each_day"] == 10
    assert client.put("/api/admin/site", json=SITE).status_code == 204
    assert client.get("/api/admin/site").json() == SITE
    assert find_actions() == [(admin.username, "change_site_choices", "site_choices")]


def test_an_admin_never_reads_the_password_of_the_mail_account(admin: User) -> None:
    client = sign_in(admin)

    assert client.get("/api/admin/mail").json() is None

    account = MAIL_ACCOUNT | {"password": WORDS_TO_LOG_IN}
    client.put("/api/admin/site", json=SITE)
    saved = client.put("/api/admin/mail", json=account)

    assert saved.status_code == 204

    answer = client.get("/api/admin/mail")

    assert answer.json()["account"] == MAIL_ACCOUNT
    assert answer.json()["last_four"] == "mple"
    assert WORDS_TO_LOG_IN not in answer.text
    assert find_actions()[1:] == [(admin.username, "change_mail_account", "mail_account")]


def test_the_mail_account_waits_for_the_address_of_the_site(admin: User) -> None:
    client = sign_in(admin)
    account = MAIL_ACCOUNT | {"password": WORDS_TO_LOG_IN}

    client.put("/api/admin/budget", json={"monthly_budget": "5"})
    refused = client.put("/api/admin/mail", json=account)

    assert (refused.status_code, refused.json()["code"]) == (409, "no_site_address")
    assert client.get("/api/admin/mail").json() is None

    client.put("/api/admin/site", json=SITE)

    assert client.put("/api/admin/mail", json=account).status_code == 204


@pytest.fixture
def direct_sender(
    mail_sender: SampleMailSender, monkeypatch: pytest.MonkeyPatch
) -> SampleMailSender:
    monkeypatch.setattr(mail, "connect_mail_sender", lambda _: mail_sender)

    return mail_sender


def test_a_test_mail_goes_to_the_admin(admin: User, direct_sender: SampleMailSender) -> None:
    assert sign_in(admin).post("/api/admin/mail/test").status_code == 204

    assert [sent.recipient for sent in direct_sender.mails] == [admin.email]
    assert find_actions() == [(admin.username, "send_test_mail", "mail_account")]


@pytest.mark.parametrize("error", [MailRefused(), MailUnavailable()])
def test_a_test_mail_that_fails_says_so(
    admin: User, direct_sender: SampleMailSender, error: Exception
) -> None:
    direct_sender.errors = [error]

    answer = sign_in(admin).post("/api/admin/mail/test")

    assert answer.status_code == 502
    assert answer.json()["code"] == "mail_not_sent"


def test_a_test_mail_needs_a_mail_account(admin: User) -> None:
    assert sign_in(admin).post("/api/admin/mail/test").json()["code"] == "not_available"


def invite(admin: User, email: str = EMAIL, role: str = "moderator") -> Response:
    return sign_in(admin).post("/api/admin/invitations", json={"email": email, "role": role})


def list_invitations(admin: User) -> list[dict[str, Any]]:
    invitations: list[dict[str, Any]] = sign_in(admin).get("/api/admin/invitations").json()

    return invitations


def sign_up(client: TestClient, link: str) -> Response:
    account = {
        "token": link.partition("#")[2],
        "name": "Mert",
        "password": NEW_WORDS,
        "is_adult": True,
        "accepted_terms": TermsVersion.CURRENT,
    }

    return client.post("/api/auth/sign-up", json=account)


def test_an_invitation_goes_out_as_a_mail_and_gives_the_role(
    admin: User, mail_sender: SampleMailSender, run_waiting_tasks: Callable[[], None]
) -> None:
    answer = invite(admin)

    assert answer.status_code == 201

    made = answer.json()

    assert made["was_mailed"]
    assert made["link"].startswith("http://localhost:3000/sign-up#")

    shown = {name: value for name, value in made.items() if name not in {"link", "was_mailed"}}

    assert list_invitations(admin) == [shown]
    assert find_actions() == [(admin.username, "invite_person", made["id"])]

    run_waiting_tasks()

    assert [sent.recipient for sent in mail_sender.mails] == [EMAIL]
    assert made["link"] in mail_sender.mails[0].text
    assert sign_up(visit(), made["link"]).json()["role"] == "moderator"
    assert list_invitations(admin) == []


def test_without_a_mail_account_the_admin_copies_the_link(admin: User) -> None:
    made = invite(admin).json()

    assert not made["was_mailed"]
    assert sign_up(visit(), made["link"]).status_code == 201


def test_a_person_with_an_account_gets_no_invitation(admin: User, user: User) -> None:
    refused = invite(admin, user.email.upper())

    assert refused.status_code == 409
    assert refused.json()["code"] == "email_has_account"
    assert find_actions() == []


def test_a_second_invitation_replaces_the_first_one(admin: User) -> None:
    first = invite(admin, role="admin").json()
    second = invite(admin, role="user").json()

    assert [found["id"] for found in list_invitations(admin)] == [second["id"]]
    assert sign_up(visit(), first["link"]).json()["code"] == "link_ended"
    assert sign_up(visit(), second["link"]).json()["role"] == "user"


def test_a_deleted_invitation_works_no_longer(admin: User) -> None:
    made = invite(admin).json()
    path = f"/api/admin/invitations/{made['id']}"

    assert sign_in(admin).delete(path).status_code == 204
    assert sign_in(admin).delete(path).status_code == 404
    assert sign_up(visit(), made["link"]).json()["code"] == "link_ended"
    assert find_actions()[1:] == [(admin.username, "delete_invitation", made["id"])]


def block(admin: User, person: User) -> Response:
    path = f"/api/admin/accounts/{person.public_id}/block"

    return sign_in(admin).put(path, json={"reason": "Spam"})


def take_the_role(admin: User, person: User) -> Response:
    path = f"/api/admin/accounts/{person.public_id}/role"

    return sign_in(admin).put(path, json={"role": "moderator"})


def delete(admin: User, person: User) -> Response:
    return sign_in(admin).delete(f"/api/admin/accounts/{person.public_id}")


@pytest.mark.parametrize("act", [block, take_the_role, delete])
def test_the_invitations_of_an_admin_end_with_the_rights_of_the_admin(
    admin: User, act: Callable[[User, User], Response]
) -> None:
    second = add_user(name="Second Admin", role=Role.ADMIN)
    ended = invite(second, "friend@example.com", role="admin").json()
    kept = invite(admin, "other@example.com").json()

    assert act(admin, second).status_code == 204

    assert [found["id"] for found in list_invitations(admin)] == [kept["id"]]
    assert sign_up(visit(), ended["link"]).json()["code"] == "link_ended"
    assert sign_up(visit(), kept["link"]).status_code == 201


def test_an_invitation_that_waits_for_the_block_of_its_admin_is_refused(admin: User) -> None:
    second = add_user(name="Second Admin", role=Role.ADMIN)
    client = sign_in(second)
    body = {"email": EMAIL, "role": "admin"}

    with ThreadPoolExecutor(max_workers=1) as threads:
        with engine.begin() as connection:
            connection.execute(
                sa.update(User).where(User.id == second.id).values(block_reason="Spam")
            )
            answer = threads.submit(client.post, "/api/admin/invitations", json=body)

            wait_until(lambda: count_waiting_connections() == 1 or answer.done())

        assert answer.result(10).status_code == 403

    assert list_invitations(admin) == []


def test_the_link_of_a_visitor_is_no_invitation(admin: User) -> None:
    add_token(LinkKind.SIGN_UP)

    assert list_invitations(admin) == []


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize(
    ("words", "web_address"),
    [
        ([], "http://localhost:3000"),
        (["http://localhost:3001"], "http://localhost:3001"),
        (["https://music.example.com/"], "https://music.example.com"),
    ],
)
def test_the_first_admin_gets_a_link_from_a_command(
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
    words: list[str],
    web_address: str,
) -> None:
    monkeypatch.setattr("sys.argv", ["invite_admin", EMAIL.upper(), *words])

    invite_admin.main()

    link = capsys.readouterr().out.strip()

    assert re.fullmatch(rf"{re.escape(web_address)}/sign-up#[0-9a-f]{{96}}", link)

    me = sign_up(visit(), link).json()

    assert (me["email"], me["role"]) == (EMAIL, Role.ADMIN)

    with pytest.raises(SystemExit, match="has an account already"):
        invite_admin.main()


@pytest.mark.parametrize(
    "words",
    [
        [],
        ["nobody"],
        ["a@example.com", "b@example.com"],
        ["a@example.com", "http://music.example.com"],
        ["a@example.com", "https://music.example.com", "more"],
    ],
)
def test_the_command_needs_one_email_and_a_safe_address(
    monkeypatch: pytest.MonkeyPatch, words: list[str]
) -> None:
    monkeypatch.setattr("sys.argv", ["invite_admin", *words])

    with pytest.raises(SystemExit, match="Use:"):
        invite_admin.main()
