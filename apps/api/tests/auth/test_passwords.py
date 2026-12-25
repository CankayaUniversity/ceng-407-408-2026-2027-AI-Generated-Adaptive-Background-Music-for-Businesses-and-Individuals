from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.auth import service
from app.auth.links import end_links
from app.auth.models import EmailLink, LinkKind, LoginSession
from app.auth.passwords import is_correct_password
from app.core.database import engine
from app.users.models import User
from app.users.service import lock_person
from tests.auth.samples import EMAIL, NEW_WORDS, add_token
from tests.samples import (
    WORDS_TO_LOG_IN,
    SampleMailSender,
    change_user,
    count_waiting_connections,
    sign_in,
    visit,
    wait_until,
)

WORDS_OF_A_THIEF = "words of somebody else"

type RunTasks = Callable[[], None]
type Step = Callable[[], object]


def ask_for_link(client: TestClient, email: str) -> Response:
    return client.post("/api/auth/password-links", json={"email": email})


def reset(client: TestClient, token: str, password: str = NEW_WORDS) -> Response:
    return client.post("/api/auth/password", json={"token": token, "password": password})


def change(
    client: TestClient, current: str = WORDS_TO_LOG_IN, password: str = NEW_WORDS
) -> Response:
    passwords = {"current_password": current, "new_password": password}

    return client.put("/api/auth/password", json=passwords)


def log_in(email: str, password: str) -> int:
    credentials = {"email": email, "password": password}

    return visit().post("/api/auth/login", json=credentials).status_code


def is_signed_in(client: TestClient) -> bool:
    return client.get("/api/users/me").status_code == 200


def test_a_person_chooses_a_new_password_with_the_link_of_the_email(
    user: User, mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    device = sign_in(user)

    assert ask_for_link(visit(), user.email).status_code == 204

    run_waiting_tasks()

    token = mail_sender.mails[0].text.partition("#")[2].split()[0]

    assert reset(visit(), token).status_code == 204
    assert not is_signed_in(device)
    assert log_in(user.email, WORDS_TO_LOG_IN) == 401
    assert log_in(user.email, NEW_WORDS) == 200
    assert reset(visit(), token).json()["code"] == "link_ended"

    run_waiting_tasks()

    assert [mail.subject for mail in mail_sender.mails[1:]] == ["Your password was changed"]


def test_a_known_and_an_unknown_email_get_the_same_answer(
    user: User, mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    known, unknown = ask_for_link(visit(), user.email), ask_for_link(visit(), EMAIL)

    assert known.status_code == unknown.status_code == 204
    assert known.content == unknown.content
    assert set(known.headers) == set(unknown.headers)

    run_waiting_tasks()

    assert [mail.recipient for mail in mail_sender.mails] == [user.email]


def test_without_a_mail_account_nobody_gets_a_link(client: TestClient, user: User) -> None:
    for email in (user.email, EMAIL):
        assert ask_for_link(client, email).json()["code"] == "not_available"

    with Session(engine) as session:
        assert session.scalars(sa.select(EmailLink)).all() == []


@pytest.mark.usefixtures("mail_sender")
def test_an_email_gets_three_links_in_an_hour() -> None:
    clients = [visit(address=f"203.0.113.{number}") for number in range(4)]

    assert [ask_for_link(client, EMAIL).status_code for client in clients] == [204] * 3 + [429]


@pytest.fixture
def do_after_the_password_check(monkeypatch: pytest.MonkeyPatch) -> Callable[[Step], None]:
    def do_one_time(step: Step) -> None:
        def check_and_do(password_hash: str | None, password: SecretStr) -> bool:
            monkeypatch.undo()

            is_correct = is_correct_password(password_hash, password)
            step()

            return is_correct

        monkeypatch.setattr(service, "is_correct_password", check_and_do)

    return do_one_time


def find_sessions() -> list[LoginSession]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(LoginSession)))


@pytest.mark.usefixtures("empty_queue")
def test_a_login_with_the_old_password_ends_when_the_password_changes(
    user: User, do_after_the_password_check: Callable[[Step], None]
) -> None:
    token = add_token(LinkKind.RESET, user.email)
    do_after_the_password_check(lambda: reset(visit(), token))

    assert log_in(user.email, WORDS_TO_LOG_IN) == 401
    assert find_sessions() == []


def test_a_login_ends_when_the_person_is_blocked(
    user: User, do_after_the_password_check: Callable[[Step], None]
) -> None:
    do_after_the_password_check(lambda: change_user(user, block_reason="Spam"))

    assert log_in(user.email, WORDS_TO_LOG_IN) == 403
    assert find_sessions() == []


@pytest.mark.usefixtures("empty_queue")
def test_a_change_with_the_old_password_ends_when_the_password_changes(
    user: User, do_after_the_password_check: Callable[[Step], None]
) -> None:
    client = sign_in(user)
    token = add_token(LinkKind.RESET, user.email)
    do_after_the_password_check(lambda: reset(visit(), token))

    refused = change(client, password=WORDS_OF_A_THIEF)

    assert (refused.status_code, refused.json()["code"]) == (422, "wrong_password")
    assert log_in(user.email, NEW_WORDS) == 200


def test_a_change_ends_when_the_person_is_blocked(
    user: User, do_after_the_password_check: Callable[[Step], None]
) -> None:
    client = sign_in(user)
    do_after_the_password_check(lambda: change_user(user, block_reason="Spam"))

    assert change(client).json()["code"] == "blocked"

    change_user(user, block_reason=None)

    assert log_in(user.email, WORDS_TO_LOG_IN) == 200


def test_a_reset_and_a_change_do_not_stop_each_other(user: User) -> None:
    token = add_token(LinkKind.RESET, user.email)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            lock_person(session, user.id)
            answer = threads.submit(reset, visit(), token)

            wait_until(lambda: count_waiting_connections() == 1)

            end_links(session, LinkKind.RESET, user.email)

        assert answer.result(10).json()["code"] == "link_ended"


def test_a_link_to_sign_up_changes_no_password(client: TestClient, user: User) -> None:
    token = add_token(LinkKind.SIGN_UP, user.email)

    assert reset(client, token).json()["code"] == "link_ended"
    assert log_in(user.email, WORDS_TO_LOG_IN) == 200


@pytest.mark.usefixtures("empty_database")
def test_a_link_without_an_account_changes_nothing(client: TestClient) -> None:
    assert reset(client, add_token(LinkKind.RESET)).json()["code"] == "link_ended"


def test_a_changed_password_signs_out_the_other_devices(user: User, other_user: User) -> None:
    this_device, other_device = sign_in(user), sign_in(user)
    device_of_another_person = sign_in(other_user)

    assert change(this_device).status_code == 204

    assert is_signed_in(this_device)
    assert not is_signed_in(other_device)
    assert is_signed_in(device_of_another_person)
    assert log_in(user.email, NEW_WORDS) == 200
    assert log_in(other_user.email, WORDS_TO_LOG_IN) == 200


def test_a_changed_password_ends_the_open_links(user: User) -> None:
    token = add_token(LinkKind.RESET, user.email)

    change(sign_in(user))

    assert reset(visit(), token).json()["code"] == "link_ended"


def test_the_old_password_is_needed_and_has_ten_attempts(user: User) -> None:
    client = sign_in(user)

    answers = [change(client, "a wrong password") for _ in range(11)]

    assert [answer.status_code for answer in answers] == [422] * 10 + [429]
    assert answers[0].json()["code"] == "wrong_password"
    assert change(client).status_code == 429


@pytest.mark.parametrize(
    ("password", "code"),
    [("a" * 9, "wrong_input"), ("a" * 201, "wrong_input"), ("Password1234", "common_password")],
)
def test_a_weak_password_is_refused(user: User, password: str, code: str) -> None:
    token = add_token(LinkKind.RESET, user.email)

    assert change(sign_in(user), password=password).json()["code"] == code
    assert reset(visit(), token, password).json()["code"] == code
    assert log_in(user.email, WORDS_TO_LOG_IN) == 200


def test_a_blocked_person_stays_blocked_with_a_new_password(user: User) -> None:
    change_user(user, block_reason="Spam")

    assert reset(visit(), add_token(LinkKind.RESET, user.email)).status_code == 204
    assert log_in(user.email, NEW_WORDS) == 403


def test_a_visitor_changes_no_password(client: TestClient) -> None:
    assert change(client).status_code == 401
