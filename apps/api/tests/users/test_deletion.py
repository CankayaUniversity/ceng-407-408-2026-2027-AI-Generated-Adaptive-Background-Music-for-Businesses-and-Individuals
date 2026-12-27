from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.auth.models import EmailLink, LinkKind
from app.clients.storage import FileType, create_file_name, read_file, save_file
from app.core.database import Base, engine
from app.notifications.schemas import NotificationKind
from app.notifications.service import notify
from app.plans.models import SavedPlan
from app.playlists.models import Playlist
from app.reports.models import Report
from app.songs.making import make_song
from app.songs.models import Song, Work, WorkError, WorkKind
from app.songs.schemas import NewSong
from app.songs.service import add_song as add_song_of
from app.users.deletion import delete_person
from app.users.models import User
from app.users.schemas import Role
from tests.auth.samples import add_token
from tests.playlists.samples import add_playlist
from tests.reports.samples import add_report, add_song_report
from tests.samples import (
    WORDS_TO_LOG_IN,
    SampleMailSender,
    add_ready_song,
    add_user,
    change_user,
    count_waiting_connections,
    save,
    sign_in,
    visit,
    wait_until,
)
from tests.songs.samples import SampleLanguageModel, SampleMusicService, add_song

type RunTasks = Callable[[], None]


def delete(client: TestClient, password: str = WORDS_TO_LOG_IN) -> Response:
    return client.post("/api/users/me/deletion", json={"password": password})


def find_all[Row: Base](row: type[Row]) -> list[Row]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(row)))


def add_file() -> str:
    name = create_file_name()
    save_file(name, b"content", FileType.MP3)

    return name


def add_work(song: Song) -> None:
    save(
        Work(
            song_id=song.id,
            user_id=song.user_id,
            kind=WorkKind.MUSIC,
            asked_at=song.created_at,
            service="sample",
            model="music-1",
            cost=Decimal("0.3"),
        )
    )


def test_an_account_goes_with_its_songs_files_and_devices(
    user: User, other_user: User, mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    audio, picture, audio_of_another_person = add_file(), add_file(), add_file()
    change_user(user, picture_file=picture)
    song = add_ready_song(user, file_name=audio)
    kept_song = add_ready_song(other_user, file_name=audio_of_another_person)
    add_work(song)
    add_token(LinkKind.RESET, user.email)

    client, other_device = sign_in(user), sign_in(user)

    deleted = delete(client)

    assert deleted.status_code == 204
    assert "Max-Age=0" in deleted.headers["Set-Cookie"]
    assert other_device.get("/api/users/me").status_code == 401

    run_waiting_tasks()

    assert [found.id for found in find_all(User)] == [other_user.id]
    assert [found.id for found in find_all(Song)] == [kept_song.id]
    assert find_all(EmailLink) == []
    assert (read_file(audio), read_file(picture)) == (None, None)
    assert read_file(audio_of_another_person) == b"content"
    assert [(mail.recipient, mail.subject) for mail in mail_sender.mails] == [
        (user.email, "Your Zonedio account is deleted")
    ]


@pytest.mark.usefixtures("empty_queue", "music_settings")
def test_the_cost_of_a_song_stays_and_its_work_has_an_end(user: User) -> None:
    add_work(add_song(user=user))

    assert delete(sign_in(user)).status_code == 204

    [work] = find_all(Work)

    assert (work.song_id, work.cost, work.error) == (None, Decimal("0.3"), WorkError.INTERRUPTED)
    assert work.ended_at is not None


@pytest.mark.usefixtures("empty_queue")
def test_an_open_question_about_a_plan_has_an_end(user: User) -> None:
    plan = add_plan(user)

    save(
        Work(
            user_id=user.id,
            plan_id=plan.id,
            kind=WorkKind.PLAN,
            service="sample",
            model="text-1",
        )
    )

    assert delete(sign_in(user)).status_code == 204

    [work] = find_all(Work)

    assert (work.user_id, work.plan_id, work.error) == (None, None, WorkError.INTERRUPTED)


@pytest.mark.usefixtures("empty_queue", "music_settings", "large_budget")
def test_a_song_in_work_ends_without_a_file_when_its_maker_leaves(user: User) -> None:
    song = add_song(user=user)
    client = sign_in(user)
    music = SampleMusicService(before_answer=lambda: delete(client))

    make_song(lambda _: SampleLanguageModel(), lambda _: music, song.id)

    assert len(music.prompts) == 1
    assert find_all(User) == []
    assert find_all(Song) == []


@pytest.mark.usefixtures("empty_queue", "music_settings")
def test_a_new_song_waits_for_the_deletion_of_the_account(user: User) -> None:
    client = sign_in(user)
    body = {"request_id": str(uuid4()), "valence": 0, "texture": 0, "energy": 0}

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            delete_person(session, session.get_one(User, user.id))
            answer = threads.submit(client.post, "/api/songs", json=body)

            wait_until(lambda: count_waiting_connections() == 1)

        assert answer.result(10).status_code == 404

    assert find_all(Song) == []


@pytest.mark.usefixtures("empty_queue", "music_settings")
def test_the_deletion_of_the_account_waits_for_a_new_song(user: User) -> None:
    client = sign_in(user)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            new_song = NewSong(request_id=uuid4(), valence=0, texture=0, energy=0)
            song = Song(**new_song.model_dump(), title_language=user.language)
            add_song_of(session, session.get_one(User, user.id), song)
            answer = threads.submit(delete, client)

            wait_until(lambda: count_waiting_connections() == 1)

        assert answer.result(10).status_code == 204

    assert find_all(User) == []
    assert find_all(Song) == []


def add_plan(user: User) -> SavedPlan:
    return save(
        SavedPlan(
            user_id=user.id,
            valence=0,
            texture=0,
            energy=0,
            wish="",
            length_ms=120_000,
            instrumental=True,
            title_language=user.language,
        )
    )


def add_copy_of_another_person(first_maker: User) -> Playlist:
    return add_playlist(add_user(), first_maker_id=first_maker.id)


def add_reported_song(reporter: User) -> Song:
    song = add_ready_song(add_user())
    add_song_report(reporter, song)

    return song


@pytest.mark.usefixtures("empty_queue")
@pytest.mark.parametrize(
    "add_row",
    [
        add_plan,
        add_playlist,
        add_copy_of_another_person,
        add_ready_song,
        add_reported_song,
        lambda user: add_report(user, kind="question", words="Hello"),
    ],
    ids=["plan", "playlist", "copy", "song", "reported song", "report"],
)
def test_the_deletion_of_the_account_waits_for_work_on_its_rows(
    user: User, add_row: Callable[[User], SavedPlan | Playlist | Song | Report]
) -> None:
    row = add_row(user)
    client = sign_in(user)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            session.get_one(type(row), row.id, with_for_update=True)
            answer = threads.submit(delete, client)

            wait_until(lambda: count_waiting_connections() == 1)

            notify(session, user.id, NotificationKind.QUESTION_READ)
            session.flush()

        assert answer.result(10).status_code == 204

    assert user.id not in [found.id for found in find_all(User)]


def test_the_password_is_needed(user: User) -> None:
    client = sign_in(user)

    refused = delete(client, "a wrong password")

    assert (refused.status_code, refused.json()["code"]) == (422, "wrong_password")
    assert client.get("/api/users/me").status_code == 200


def test_the_last_admin_stays(admin: User) -> None:
    refused = delete(sign_in(admin))

    assert (refused.status_code, refused.json()["code"]) == (409, "last_admin")
    assert len(find_all(User)) == 1

    blocked_admin = add_user(name="Other", role=Role.ADMIN)
    change_user(blocked_admin, block_reason="Spam")

    assert delete(sign_in(admin)).status_code == 409

    add_user(name="Third", role=Role.ADMIN)

    assert delete(sign_in(admin)).status_code == 204


def test_two_admins_who_leave_at_the_same_time_leave_one(admin: User) -> None:
    clients = [sign_in(admin), sign_in(add_user(name="Other", role=Role.ADMIN))]

    with ThreadPoolExecutor(max_workers=2) as threads:
        answers = list(threads.map(lambda client: delete(client).status_code, clients))

    assert sorted(answers) == [204, 409]


def test_a_visitor_deletes_nothing() -> None:
    assert delete(visit()).status_code == 401
