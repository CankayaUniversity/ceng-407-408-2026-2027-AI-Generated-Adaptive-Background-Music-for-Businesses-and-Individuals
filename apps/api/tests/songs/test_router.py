import json
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.clients.storage import FileType, read_file, save_file
from app.core.database import engine
from app.core.language import TEXTS, Language
from app.songs.audio_files import LostAudioError
from app.songs.lock import lock_song
from app.songs.models import FailureReason, Like, Song, SongState, Work, WorkKind
from app.users.models import User
from tests.samples import add_ready_song, add_user, save, sign_in, visit
from tests.songs.samples import (
    FRAME,
    GOOD_AUDIO,
    PRICE,
    SampleLanguageModel,
    SampleMusicService,
    add_song,
    answer_with,
    cancel,
    find_song,
    find_work,
    run,
    save_music_settings,
)

pytestmark = pytest.mark.usefixtures("music_settings")

MOOD = {"valence": 0.4, "texture": -0.6, "energy": -0.3}


def add_song_with_audio(user: User, **values: object) -> Song:
    song = add_ready_song(user, **values)
    save_file(str(song.file_name), GOOD_AUDIO, FileType.MP3)

    return song


def make_address(song: Song, ending: str = "") -> str:
    return f"/api/songs/{song.public_id}{ending}"


def list_ids(client: TestClient, address: str) -> list[str]:
    return [item["id"] for item in client.get(address).json()["items"]]


def test_a_mood_becomes_a_song_in_the_language_of_the_person() -> None:
    client = sign_in(add_user(language=Language.TURKISH))
    request_id = str(uuid4())

    first = client.post("/api/songs", json=MOOD | {"request_id": request_id})
    second = client.post("/api/songs", json=MOOD | {"request_id": request_id})

    assert (first.status_code, second.status_code) == (202, 202)
    assert first.json() == second.json()
    assert first.json() == MOOD | {
        "id": first.json()["id"],
        "title": None,
        "state": "working",
        "failure": None,
        "place_in_line": None,
        "seconds_left": None,
        "created_at": first.json()["created_at"],
        "song": None,
    }

    with Session(engine) as session:
        [song] = session.scalars(sa.select(Song)).all()

    assert (song.length_ms, song.instrumental) == (120_000, True)
    assert song.title_language is Language.TURKISH


@pytest.mark.parametrize(
    "changes",
    [
        {"length_ms": 29_999},
        {"length_ms": 300_001},
        {"wish": "a" * 201},
        {"wish": "a\0b"},
        {"summary": "a\0b"},
        {"tags": ["a\0b"]},
        {"valence": 1.1},
        {"prompt": "loud rock"},
        {"model": "music-2"},
        {"request_id": "1"},
        {"title_language": "tr"},
    ],
)
def test_a_wrong_request_is_refused(user: User, changes: dict[str, object]) -> None:
    client = sign_in(user)

    answer = client.post("/api/songs", json=MOOD | {"request_id": str(uuid4())} | changes)

    assert (answer.status_code, answer.json()["code"]) == (422, "wrong_input")
    assert list_ids(client, "/api/songs") == []


def test_a_person_lists_only_own_songs_and_can_choose_a_state(user: User, other_user: User) -> None:
    ready, working = add_ready_song(user), add_song(user=user)
    add_ready_song(user, hidden_at=datetime.now(UTC))
    add_ready_song(other_user, visibility="public")
    client = sign_in(user)

    assert list_ids(client, "/api/songs") == [str(working.public_id), str(ready.public_id)]
    assert list_ids(client, "/api/songs?state=ready") == [str(ready.public_id)]
    assert client.get("/api/songs?state=lost").status_code == 422


def test_the_details_of_a_song(user: User, other_user: User) -> None:
    song = add_ready_song(user, visibility="unlisted", play_count=7)
    save(Like(user_id=other_user.id, song_id=song.id))

    answer = sign_in(other_user).get(make_address(song)).json()

    assert (
        answer.items()
        >= {
            "description": "A soft guitar for a slow morning.",
            "tags": ["calm", "guitar"],
            "tempo": 72,
            "instrumental": True,
            "play_count": 7,
            "like_count": 1,
            "is_mine": False,
            "is_liked": True,
        }.items()
    )
    assert datetime.fromisoformat(answer["made_at"]) == song.ended_at
    assert answer.keys().isdisjoint({"prompt", "wish", "file_name", "service_song_id"})


READ_ADDRESSES = ["", "/audio"]
ADDRESSES_OF_THE_MAKER = [
    ("GET", "/status", None),
    ("GET", "/download", None),
    ("PATCH", "", {"title": "Mine"}),
    ("DELETE", "", None),
    ("POST", "/cancel", None),
    ("POST", "/again", {"request_id": str(uuid4())}),
]


@pytest.mark.parametrize("ending", READ_ADDRESSES)
@pytest.mark.parametrize(
    ("visibility", "statuses"),
    [("private", [200, 404, 404]), ("unlisted", [200] * 3), ("public", [200] * 3)],
)
def test_who_can_open_and_hear_a_song(
    user: User,
    other_user: User,
    ending: str,
    visibility: str,
    statuses: list[int],
) -> None:
    address = make_address(add_song_with_audio(user, visibility=visibility), ending)
    clients = [sign_in(user), sign_in(other_user), visit()]

    assert [visitor.get(address).status_code for visitor in clients] == statuses


@pytest.mark.parametrize(("method", "ending", "body"), ADDRESSES_OF_THE_MAKER)
def test_only_the_maker_manages_a_song(
    user: User,
    other_user: User,
    method: str,
    ending: str,
    body: dict[str, str] | None,
) -> None:
    song = add_song_with_audio(user, visibility="public")
    address = make_address(song, ending)

    assert sign_in(other_user).request(method, address, json=body).status_code == 404
    assert visit().request(method, address, json=body).status_code == 401
    assert find_song(song).title == "Quiet Rain"


@pytest.mark.parametrize(
    "values",
    [
        {"state": SongState.WAITING, "ended_at": None},
        {"state": SongState.WORKING, "ended_at": None},
        {"state": SongState.CANCELED},
        {"state": SongState.NEEDS_REVIEW},
        {"state": SongState.FAILED, "failure_reason": FailureReason.OTHER},
    ],
    ids=lambda values: values["state"],
)
def test_only_a_ready_song_can_be_heard(user: User, values: dict[str, object]) -> None:
    song = add_song_with_audio(user, **values)

    assert sign_in(user).get(make_address(song, "/audio")).status_code == 404


def test_a_part_of_the_audio_can_be_read(user: User) -> None:
    song = add_song_with_audio(user, visibility="public")

    answer = sign_in(user).get(make_address(song, "/audio"), headers={"Range": "bytes=0-3"})

    assert (answer.status_code, answer.content) == (206, FRAME)
    assert answer.headers["Content-Range"] == f"bytes 0-3/{len(GOOD_AUDIO)}"
    assert answer.headers["Content-Type"] == "audio/mpeg"


def test_the_download_has_the_name_of_the_song_and_says_who_made_it() -> None:
    user = add_user(name="Gökçe Kahve", language=Language.TURKISH)
    song = add_song_with_audio(user, title="Güneş / Doğdu mu?")

    answer = sign_in(user).get(make_address(song, "/download"))

    assert answer.headers["Content-Disposition"] == (
        "attachment; filename*=UTF-8''G%C3%BCne%C5%9F%20_%20Do%C4%9Fdu%20mu_.mp3"
    )
    assert answer.headers["Content-Type"] == "audio/mpeg"
    assert answer.content.startswith(b"ID3\x03\x00")
    assert answer.content.endswith(GOOD_AUDIO)

    for text in (
        "Güneş / Doğdu mu?",
        "Gökçe Kahve",
        TEXTS[Language.TURKISH]["songs"]["made_by_ai"],
    ):
        assert text.encode("utf-16") in answer.content


def test_a_lost_file_is_reported_as_an_error_and_not_as_a_missing_song(user: User) -> None:
    address = make_address(add_ready_song(user), "/download")

    with pytest.raises(LostAudioError):
        sign_in(user).get(address)


def test_a_maker_changes_the_title_and_the_visibility(client: TestClient, user: User) -> None:
    song = add_ready_song(user)
    maker = sign_in(user)

    renamed = maker.patch(make_address(song), json={"title": " Yeni Ad "}).json()
    shared = maker.patch(make_address(song), json={"visibility": "public"}).json()

    assert (renamed["title"], renamed["visibility"]) == ("Yeni Ad", "private")
    assert (shared["title"], shared["visibility"]) == ("Yeni Ad", "public")
    assert client.get(make_address(song)).json()["title"] == "Yeni Ad"
    assert maker.patch(make_address(song), json={"title": " "}).status_code == 422


def test_a_song_that_is_not_ready_cannot_be_changed(user: User) -> None:
    song = add_song(user=user)

    assert sign_in(user).patch(make_address(song), json={"title": "New"}).status_code == 404


def test_a_deleted_song_loses_its_file_and_keeps_its_cost(
    user: User, run_waiting_tasks: Callable[[], None]
) -> None:
    song = add_song_with_audio(user)
    work = Work(
        song_id=song.id,
        kind=WorkKind.MUSIC,
        asked_at=song.created_at,
        service="s",
        model="m",
        cost=PRICE,
    )
    save(work)
    client = sign_in(user)

    assert client.delete(make_address(song)).status_code == 204
    assert client.delete(make_address(song)).status_code == 404

    run_waiting_tasks()

    assert read_file(str(song.file_name)) is None
    assert [(paid.song_id, paid.cost) for paid in find_work(WorkKind.MUSIC)] == [(None, PRICE)]


def test_songs_that_wait_and_songs_in_work_cannot_be_deleted(user: User) -> None:
    save_music_settings(songs_at_once=1)
    songs = [add_song(user=user) for _ in range(2)]
    client = sign_in(user)

    assert [song.state for song in songs] == [SongState.WORKING, SongState.WAITING]

    for song in songs:
        answer = client.delete(make_address(song))

        assert (answer.status_code, answer.json()["code"]) == (409, "song_in_work")


def test_a_canceled_song_can_be_deleted_after_its_work_ended(user: User) -> None:
    song = add_song(user=user)
    client = sign_in(user)
    cancel(song)

    with lock_song(song.id):
        assert client.delete(make_address(song)).status_code == 409

    assert client.delete(make_address(song)).status_code == 204


@pytest.mark.usefixtures("empty_queue")
def test_the_task_of_a_deleted_song_ends_without_an_error(
    user: User,
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
) -> None:
    song = add_song(user=user)
    cancel(song)
    sign_in(user).delete(make_address(song))

    run_waiting_tasks()

    assert find_task_states("app.songs.tasks.make_waiting_song") == ["succeeded"]


def test_songs_that_wait_and_songs_in_work_can_be_canceled(user: User) -> None:
    save_music_settings(songs_at_once=1)
    working, waiting = add_song(user=user), add_song(user=user)
    client = sign_in(user)

    def show(song: Song) -> tuple[str, int | None]:
        status = client.get(make_address(song, "/status")).json()

        return status["state"], status["place_in_line"]

    assert [show(song) for song in (working, waiting)] == [("working", None), ("waiting", 1)]

    for song in (waiting, working, working):
        answer = client.post(make_address(song, "/cancel"))

        assert answer.status_code == 200
        assert (answer.json()["state"], answer.json()["place_in_line"]) == ("canceled", None)


def test_a_song_that_ended_cannot_be_canceled(user: User) -> None:
    answer = sign_in(user).post(make_address(add_ready_song(user), "/cancel"))

    assert (answer.status_code, answer.json()["code"]) == (409, "song_already_ended")


@pytest.mark.usefixtures("large_budget")
def test_the_same_song_is_made_again_without_a_new_question(user: User) -> None:
    song = run(add_song(user=user), SampleMusicService())
    client = sign_in(user)
    body = {"request_id": str(uuid4())}

    first = client.post(make_address(song, "/again"), json=body)
    second = client.post(make_address(song, "/again"), json=body)

    assert first.status_code == 202
    assert (first.json()["title"], first.json()["state"]) == ("Quiet Rain", "working")
    assert first.json()["id"] == second.json()["id"] != str(song.public_id)

    with Session(engine) as session:
        again = session.scalars(sa.select(Song).where(Song.id != song.id)).one()

    language_model, music = SampleLanguageModel(), SampleMusicService()
    made = run(again, music, language_model)

    assert (made.wish, made.length_ms, made.genre) == (song.wish, song.length_ms, song.genre)
    assert made.state == "ready"
    assert music.prompts == [song.prompt]
    assert language_model.texts == []


@pytest.mark.usefixtures("large_budget")
def test_a_song_that_had_no_plan_gets_one_when_it_is_made_again(user: User) -> None:
    failed = run(add_song(user=user), SampleMusicService(), SampleLanguageModel("", ""))
    body = {"request_id": str(uuid4())}

    assert sign_in(user).post(make_address(failed, "/again"), json=body).status_code == 202

    with Session(engine) as session:
        again = session.scalars(sa.select(Song).where(Song.id != failed.id)).one()

    made = run(again, SampleMusicService(), SampleLanguageModel(answer_with(title="Second")))

    assert (made.state, made.title) == ("ready", "Second")


@pytest.mark.usefixtures("large_budget")
def test_a_changed_song_that_failed_keeps_its_change_when_it_is_made_again(user: User) -> None:
    failed = add_ready_song(user, title="Sezen", new_description="A slow ney.", length_ms=30_000)
    body = {"request_id": str(uuid4())}

    assert sign_in(user).post(make_address(failed, "/again"), json=body).status_code == 202

    with Session(engine) as session:
        again = session.scalars(sa.select(Song).where(Song.id != failed.id)).one()

    language_model = SampleLanguageModel(answer_with(style="a slow ney"))
    music = SampleMusicService()
    made = run(again, music, language_model)

    assert json.loads(language_model.texts[0])["change"]["new_description"] == "A slow ney."
    assert "Sezen" not in language_model.texts[0]
    assert "a slow ney" in music.prompts[0]
    assert (made.state, made.new_description) == ("ready", None)


def test_a_person_likes_a_song_one_time(user: User, other_user: User) -> None:
    song = add_ready_song(other_user, visibility="public")
    client = sign_in(user)

    for _ in range(2):
        assert client.put(make_address(song, "/like")).status_code == 204

    assert client.get(make_address(song)).json()["like_count"] == 1
    assert list_ids(client, "/api/songs/liked") == [str(song.public_id)]

    for _ in range(2):
        assert client.delete(make_address(song, "/like")).status_code == 204

    assert list_ids(client, "/api/songs/liked") == []


def test_a_song_that_a_person_cannot_see_cannot_be_liked(user: User, other_user: User) -> None:
    song = add_ready_song(other_user)
    client = sign_in(user)

    assert client.put(make_address(song, "/like")).status_code == 404
    assert client.delete(make_address(song, "/like")).status_code == 404
    assert client.put(f"/api/songs/{uuid4()}/like").status_code == 404


def test_liked_songs_are_newest_first_and_leave_when_they_become_private(
    user: User, other_user: User
) -> None:
    now = datetime.now(UTC)
    songs = [
        add_ready_song(other_user, visibility=visibility)
        for visibility in ("public", "unlisted", "private")
    ]
    hidden = add_ready_song(user, hidden_at=now)

    for minutes, song in enumerate([*songs, hidden]):
        created_at = now + timedelta(minutes=minutes)
        save(Like(user_id=user.id, song_id=song.id, created_at=created_at))

    client = sign_in(user)

    assert list_ids(client, "/api/songs/liked") == [
        str(songs[1].public_id),
        str(songs[0].public_id),
    ]
    assert client.delete(make_address(songs[2], "/like")).status_code == 204
