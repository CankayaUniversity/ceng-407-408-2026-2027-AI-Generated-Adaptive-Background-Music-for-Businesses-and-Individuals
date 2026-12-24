from collections.abc import Callable
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response

from app.core.api import Api
from app.core.database import engine
from app.core.language import TEXTS, Language
from app.songs.models import Song
from app.songs.router import create_song_router
from tests.access_rules import Everyone, Nobody
from tests.songs.samples import (
    GOOD_AUDIO,
    SampleLanguageModel,
    SampleMusicService,
    save_music_settings,
)

type RunTasks = Callable[[], None]
type UseServices = Callable[[SampleLanguageModel, SampleMusicService], None]

WISHES = {
    "valence": 0.4,
    "texture": -0.6,
    "energy": -0.3,
    "summary": "A small cafe",
    "tags": ["calm"],
    "wish": "soft piano",
    "instrumental": True,
    "title_language": "en",
}

FIELDS = {
    "id",
    "state",
    "title",
    "wishes",
    "length_ms",
    "real_length_ms",
    "created_at",
    "place_in_line",
    "usual_seconds",
    "failure",
}

pytestmark = pytest.mark.usefixtures("empty_queue", "empty_songs", "music_settings", "large_budget")


def connect(access: Everyone | Nobody, language: str = "en") -> TestClient:
    api = Api()
    api.include_router(create_song_router(access))

    return TestClient(api, cookies={"language": language})


@pytest.fixture
def user() -> TestClient:
    return connect(Everyone())


def ask_for_song(user: TestClient, **changes: object) -> Response:
    body = WISHES | {"request_id": str(uuid4()), "length_ms": 30_000} | changes

    return user.post("/api/songs", json=body)


def add_song(user: TestClient) -> str:
    return str(ask_for_song(user).json()["id"])


def set_columns(**values: object) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(Song).values(values))


def test_a_song_is_requested_made_and_played(
    user: TestClient, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())

    requested = ask_for_song(user)
    address = f"/api/songs/{requested.json()['id']}"

    assert requested.status_code == 202
    assert requested.json()["state"] == "working"
    assert requested.json()["title"] is None
    assert requested.json()["usual_seconds"] is None

    run_waiting_tasks()

    song = user.get(address).json()

    assert (song["state"], song["title"]) == ("ready", "Quiet Rain")
    assert song["wishes"] == WISHES
    assert (song["length_ms"], song["real_length_ms"]) == (30_000, 30_000)
    assert isinstance(song["usual_seconds"], int)
    assert song["failure"] is None


def test_a_ready_song_can_be_played_from_each_point(
    user: TestClient, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    address = f"/api/songs/{add_song(user)}"
    run_waiting_tasks()

    audio = user.get(f"{address}/audio")

    assert audio.status_code == 200
    assert audio.headers["Content-Type"] == "audio/mpeg"
    assert audio.content == GOOD_AUDIO

    part = user.get(f"{address}/audio", headers={"Range": "bytes=2-9"})

    assert part.status_code == 206
    assert part.headers["Content-Range"] == f"bytes 2-9/{len(GOOD_AUDIO)}"
    assert part.content == GOOD_AUDIO[2:10]

    after_the_end = user.get(f"{address}/audio", headers={"Range": "bytes=9999999-"})

    assert (after_the_end.status_code, after_the_end.json()["code"]) == (416, "no_such_part")


def test_the_same_request_gives_the_same_song(user: TestClient) -> None:
    request_id = str(uuid4())

    first = ask_for_song(user, request_id=request_id)
    second = ask_for_song(user, request_id=request_id, wish="other")

    assert second.status_code == 202
    assert second.json() == first.json()


def test_the_answer_has_only_what_the_user_can_see(
    user: TestClient, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    requested = ask_for_song(user)
    run_waiting_tasks()
    address = f"/api/songs/{requested.json()['id']}"

    with engine.connect() as connection:
        saved = connection.execute(sa.select(Song.__table__)).one()

    for answer in (requested, user.get(address)):
        assert answer.json().keys() == FIELDS
        assert answer.json()["wishes"].keys() == WISHES.keys()

        for hidden in (saved.file_name, saved.prompt, saved.service_song_id, "music-1", "sample"):
            assert hidden not in answer.text

    audio = user.get(f"{address}/audio")

    assert saved.file_name not in str(audio.headers)


@pytest.mark.parametrize(
    ("method", "path"),
    [("POST", ""), ("GET", "/{id}"), ("POST", "/{id}/cancel"), ("GET", "/{id}/audio")],
)
def test_the_access_rule_protects_each_address(user: TestClient, method: str, path: str) -> None:
    song_id = add_song(user)
    body = WISHES | {"request_id": str(uuid4())}

    response = connect(Nobody()).request(
        method, f"/api/songs{path.format(id=song_id)}", json=body if path == "" else None
    )

    assert response.status_code == 404
    assert response.json().keys() == {"code", "message"}

    with engine.connect() as connection:
        assert [row.state.value for row in connection.execute(sa.select(Song.state))] == ["working"]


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
        {"title_language": "de"},
    ],
)
def test_a_wrong_request_is_refused(user: TestClient, changes: dict[str, object]) -> None:
    response = ask_for_song(user, **changes)

    assert (response.status_code, response.json()["code"]) == (422, "wrong_input")

    with engine.connect() as connection:
        assert connection.execute(sa.select(Song.id)).all() == []


@pytest.mark.parametrize(
    "path", ["/api/songs/{id}", "/api/songs/{id}/audio", "/api/songs/{id}/cancel"]
)
def test_an_unknown_song_is_not_found(user: TestClient, path: str) -> None:
    method = "POST" if path.endswith("cancel") else "GET"

    response = user.request(method, path.format(id=uuid4()))

    assert (response.status_code, response.json()["code"]) == (404, "not_found")


@pytest.mark.parametrize(
    "values",
    [
        {"state": "waiting"},
        {"state": "working"},
        {"state": "canceled", "ended_at": sa.func.now()},
        {"state": "needs_review", "ended_at": sa.func.now()},
        {"state": "failed", "ended_at": sa.func.now(), "failure_reason": "other"},
    ],
)
def test_only_a_ready_song_can_be_played(user: TestClient, values: dict[str, object]) -> None:
    song_id = add_song(user)
    set_columns(file_name="a-file", **values)

    response = user.get(f"/api/songs/{song_id}/audio")

    assert (response.status_code, response.json()["code"]) == (404, "not_found")


def test_songs_that_wait_and_songs_in_work_can_be_canceled(user: TestClient) -> None:
    save_music_settings(songs_at_once=1)
    working, waiting = ask_for_song(user).json(), ask_for_song(user).json()

    assert (working["state"], working["place_in_line"]) == ("working", None)
    assert (waiting["state"], waiting["place_in_line"]) == ("waiting", 1)

    for song in (waiting, working, working):
        response = user.post(f"/api/songs/{song['id']}/cancel")

        assert response.status_code == 200
        assert response.json()["state"] == "canceled"
        assert response.json()["place_in_line"] is None


def test_a_song_that_ended_cannot_be_canceled(
    user: TestClient, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    song_id = add_song(user)
    run_waiting_tasks()

    response = user.post(f"/api/songs/{song_id}/cancel")

    assert (response.status_code, response.json()["code"]) == (409, "song_already_ended")


@pytest.mark.parametrize(
    ("state", "reason", "code"),
    [
        ("failed", "artist_name", "artist_name_refused"),
        ("failed", "harmful_text", "harmful_text_refused"),
        ("failed", "unavailable", "not_available"),
        ("failed", "other", "song_not_finished"),
        ("needs_review", None, "song_not_finished"),
    ],
)
def test_a_song_without_success_has_a_text_in_the_language_of_the_user(
    user: TestClient, state: str, reason: str | None, code: str
) -> None:
    song_id = add_song(user)
    set_columns(state=state, failure_reason=reason, ended_at=sa.func.now())

    turkish = connect(Everyone(), "tr").get(f"/api/songs/{song_id}").json()["failure"]
    english = user.get(f"/api/songs/{song_id}").json()["failure"]

    assert turkish == {"code": code, "message": TEXTS[Language.TURKISH]["errors"][code]}
    assert english == {"code": code, "message": TEXTS[Language.ENGLISH]["errors"][code]}
