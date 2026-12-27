from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.auth.models import LoginSession
from app.clients.storage import FileType, create_file_name, read_file, save_file
from app.core.database import engine
from app.songs.models import SongState
from app.users.models import User
from app.users.schemas import Role
from tests.admin.samples import find_actions
from tests.playlists.samples import add_playlist
from tests.reports.samples import add_report, add_song_report, find_news, find_report
from tests.samples import (
    WORDS_TO_LOG_IN,
    SampleMailSender,
    add_ready_song,
    add_user,
    change_user,
    sign_in,
    visit,
)

ACCOUNTS = "/api/admin/accounts"


def find_user(user: User) -> User | None:
    with Session(engine) as session:
        return session.get(User, user.id)


def list_names(client: TestClient, words: str) -> list[str]:
    page = client.get(ACCOUNTS, params={"words": words}).json()

    return [account["name"] for account in page["items"]]


def change_role(client: TestClient, user: User, role: str) -> Response:
    return client.put(f"{ACCOUNTS}/{user.public_id}/role", json={"role": role})


def block(client: TestClient, user: User, reason: str = "Spam") -> Response:
    return client.put(f"{ACCOUNTS}/{user.public_id}/block", json={"reason": reason})


def test_the_list_shows_each_account(admin: User, user: User) -> None:
    add_ready_song(user)
    add_ready_song(user)
    add_ready_song(user, state=SongState.CANCELED)

    newest, oldest = sign_in(admin).get(ACCOUNTS).json()["items"]

    assert newest == {
        "id": str(user.public_id),
        "email": user.email,
        "name": "Kule Kahve",
        "username": "kule_kahve",
        "role": "user",
        "block_reason": None,
        "created_at": newest["created_at"],
        "song_count": 2,
        "hidden_count": 0,
    }
    assert (oldest["name"], oldest["role"], oldest["song_count"]) == ("Ada Aksoy", "admin", 0)


def test_the_list_counts_what_moderators_have_hidden(
    admin: User, user: User, other_user: User
) -> None:
    now = datetime.now(UTC)
    add_ready_song(user, hidden_at=now)
    add_playlist(user, hidden_at=now)
    add_playlist(user)
    add_ready_song(other_user)

    accounts = sign_in(admin).get(ACCOUNTS).json()["items"]

    assert {account["name"]: account["hidden_count"] for account in accounts} == {
        user.name: 2,
        other_user.name: 0,
        admin.name: 0,
    }


def test_the_search_looks_at_name_username_and_email(
    admin: User, user: User, other_user: User
) -> None:
    client = sign_in(admin)

    assert list_names(client, "KULE") == ["Kule Kahve"]
    assert list_names(client, " deniz_k ") == ["Deniz Kaya"]
    assert list_names(client, other_user.email.upper()) == ["Deniz Kaya"]
    assert list_names(client, user.email) == ["Kule Kahve"]
    assert list_names(client, "%") == []
    assert list_names(client, "nobody") == []
    assert client.get(ACCOUNTS, params={"words": "a" * 101}).status_code == 422


@pytest.mark.parametrize("words", ["GÜLŞAH", "Gulşah", "INCE", "İnce", "gulsah.ince@"])
def test_the_search_finds_a_name_without_its_marks(admin: User, words: str) -> None:
    change_user(add_user(name="Gülşah İnce"), email="gülşah.ince@example.com")

    assert list_names(sign_in(admin), words) == ["Gülşah İnce"]


def test_words_without_a_letter_find_nobody(admin: User) -> None:
    only_a_mark = "\N{COMBINING DOT ABOVE}"

    assert list_names(sign_in(admin), only_a_mark) == []
    assert list_names(sign_in(admin), "") == ["Ada Aksoy"]


def test_an_admin_gives_a_role_that_works_on_the_next_request(admin: User, user: User) -> None:
    person = sign_in(user)

    assert person.get("/api/reports").status_code == 403
    assert change_role(sign_in(admin), user, "moderator").status_code == 204
    assert person.get("/api/reports").status_code == 200
    assert person.get(ACCOUNTS).status_code == 403
    assert find_actions() == [(admin.username, "change_role", user.username)]


def test_a_block_ends_all_sessions_and_gives_the_reason(admin: User, user: User) -> None:
    devices = [sign_in(user), sign_in(user)]
    client = sign_in(admin)

    assert block(client, user, "  You sent spam.  ").status_code == 204
    assert [device.get("/api/users/me").status_code for device in devices] == [401, 401]

    with Session(engine) as session:
        owners = session.scalars(sa.select(LoginSession.user_id)).all()

    assert owners == [admin.id]

    login = {"email": user.email, "password": WORDS_TO_LOG_IN}
    refused = visit().post("/api/auth/login", json=login, headers={"Cookie": "language=en"})

    assert refused.json() == {
        "code": "blocked",
        "message": "Your account is closed. Reason: You sent spam.",
    }

    assert client.get(ACCOUNTS).json()["items"][0]["block_reason"] == "You sent spam."
    assert client.delete(f"{ACCOUNTS}/{user.public_id}/block").status_code == 204
    assert visit().post("/api/auth/login", json=login).status_code == 200
    assert [action for _, action, _ in find_actions()] == ["block_account", "unblock_account"]


@pytest.mark.parametrize("reason", ["", "   ", "a" * 301])
def test_a_block_needs_a_reason(admin: User, user: User, reason: str) -> None:
    assert block(sign_in(admin), user, reason).status_code == 422


def test_a_block_decides_the_open_reports_about_the_person(
    admin: User, user: User, other_user: User
) -> None:
    about_person = add_report(other_user, kind="person", person_id=user.id)
    about_song = add_song_report(other_user, add_ready_song(user))

    assert block(sign_in(admin), user).status_code == 204

    assert find_report(about_person.public_id).decision == "hide"
    assert find_report(about_song.public_id).decision is None
    assert find_news(other_user) == [("report_accepted", None, None)]


def test_an_admin_deletes_an_account_with_its_songs_and_files(
    admin: User,
    user: User,
    mail_sender: SampleMailSender,
    run_waiting_tasks: Callable[[], None],
) -> None:
    audio = create_file_name()
    save_file(audio, b"content", FileType.MP3)
    add_ready_song(user, file_name=audio)

    assert sign_in(admin).delete(f"{ACCOUNTS}/{user.public_id}").status_code == 204

    run_waiting_tasks()

    assert find_user(user) is None
    assert read_file(audio) is None
    assert [mail.recipient for mail in mail_sender.mails] == [user.email]
    assert find_actions() == [(admin.username, "delete_account", user.username)]


type Act = Callable[[TestClient, User], Response]

ACTS: dict[str, Act] = {
    "role": lambda client, user: change_role(client, user, "user"),
    "block": block,
    "unblock": lambda client, user: client.delete(f"{ACCOUNTS}/{user.public_id}/block"),
    "delete": lambda client, user: client.delete(f"{ACCOUNTS}/{user.public_id}"),
}


@pytest.mark.parametrize("act", ACTS.values(), ids=ACTS)
def test_an_admin_changes_nothing_on_the_own_account(admin: User, act: Act) -> None:
    add_user(name="Second Admin", role=Role.ADMIN)

    response = act(sign_in(admin), admin)

    assert (response.status_code, response.json()["code"]) == (409, "own_account")
    assert find_actions() == []

    unchanged = find_user(admin)

    assert unchanged is not None
    assert (unchanged.role, unchanged.block_reason) == (Role.ADMIN, None)


@pytest.mark.parametrize("act", ACTS.values(), ids=ACTS)
def test_an_unknown_account_is_not_found(admin: User, act: Act) -> None:
    assert act(sign_in(admin), User(public_id=uuid4())).status_code == 404


@pytest.mark.parametrize("name", ["role", "block", "delete"])
def test_two_admins_cannot_remove_each_other_at_the_same_time(admin: User, name: str) -> None:
    second = add_user(name="Second Admin", role=Role.ADMIN)
    pairs = [(sign_in(admin), second), (sign_in(second), admin)]

    with ThreadPoolExecutor(max_workers=2) as threads:
        answers = list(threads.map(lambda pair: ACTS[name](*pair), pairs))

    statuses = sorted(answer.status_code for answer in answers)
    admins = [found for found in map(find_user, (admin, second)) if found is not None]

    assert statuses[0] == 204
    assert statuses[1] in {401, 403}
    assert [found.role for found in admins if found.block_reason is None].count(Role.ADMIN) == 1


def test_an_admin_can_act_on_a_blocked_admin(admin: User) -> None:
    second = add_user(name="Second Admin", role=Role.ADMIN)
    change_user(second, block_reason="Spam")

    assert change_role(sign_in(admin), second, "user").status_code == 204
