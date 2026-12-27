import json
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.clients.language_model import LanguageModelRefused, LanguageModelUnavailable
from app.clients.music.service import ResultUnknown
from app.core.database import engine
from app.core.language import Language
from app.core.tasks import run_lost_tasks_again
from app.plans import tasks
from app.plans.making import make_plan, select_recent_songs
from app.plans.models import SavedPlan
from app.plans.tasks import make_waiting_plan, take_care_of_plans
from app.songs.making import TryAgainLater
from app.songs.models import Song, WorkError, WorkKind
from app.songs.planning import read_recent_songs
from app.users.deletion import delete_person
from app.users.models import User, UserStyle
from app.users.service import lock_person
from app.users.styles import find_style_words
from tests.samples import (
    add_ready_song,
    add_user,
    change_user,
    count_waiting_connections,
    save,
    sign_in,
    wait_until,
    write_site_choices,
)
from tests.songs.samples import (
    LISTENER,
    SampleLanguageModel,
    SampleMusicService,
    answer_with,
    find_work,
    make_idea,
    run,
)

type RunTasks = Callable[[], None]

pytestmark = pytest.mark.usefixtures("empty_queue", "music_settings", "large_budget")

MOOD = {"valence": 0.4, "texture": -0.6, "energy": -0.3}

IDEAS = [
    make_idea(title=f"Song {number}", tempo=70 + 5 * number, style=f"folk number {number}")
    for number in range(1, 6)
]


def answer_with_ideas(ideas: Sequence[object] = IDEAS) -> str:
    return json.dumps({"result": "plan", "songs": ideas})


def change_idea(**changes: object) -> str:
    return answer_with_ideas([*IDEAS[:4], make_idea(**({"title": "Song 5"} | changes))])


def refuse(reason: str) -> str:
    return json.dumps({"result": "refusal", "reason": reason})


def ask_for_plan(client: TestClient, **changes: object) -> str:
    wishes = {"length_ms": 30_000, "wish": "soft guitar"}
    answer = client.post("/api/plans", json=MOOD | wishes | changes)

    assert answer.status_code == 202

    plan_id: str = answer.json()["id"]

    return plan_id


def find_plan() -> SavedPlan:
    with Session(engine) as session:
        return session.scalars(sa.select(SavedPlan)).one()


def make(language_model: SampleLanguageModel) -> None:
    make_plan(lambda _: language_model, find_plan().id)


@pytest.fixture
def maker(user: User) -> TestClient:
    return sign_in(user)


@pytest.fixture
def plan_address(maker: TestClient) -> str:
    plan_id = ask_for_plan(maker)
    make(SampleLanguageModel(answer_with_ideas()))

    return f"/api/plans/{plan_id}"


def test_a_mood_becomes_five_songs(
    maker: TestClient, monkeypatch: pytest.MonkeyPatch, run_waiting_tasks: RunTasks
) -> None:
    language_model = SampleLanguageModel(answer_with_ideas())
    monkeypatch.setattr(tasks, "connect_song_planner", lambda _: language_model)

    first = maker.post("/api/plans", json=MOOD | {"wish": "soft guitar", "tags": ["calm"]})

    assert first.status_code == 202
    assert first.json() == MOOD | {
        "id": first.json()["id"],
        "state": "working",
        "failure": None,
        "wish": "soft guitar",
        "summary": None,
        "tags": ["calm"],
        "instrumental": True,
        "length_ms": 120_000,
        "created_at": first.json()["created_at"],
        "songs": [],
    }

    run_waiting_tasks()

    ready = maker.get(f"/api/plans/{first.json()['id']}").json()

    assert ready["state"] == "ready"
    assert [song["number"] for song in ready["songs"]] == [1, 2, 3, 4, 5]
    assert ready["songs"][0] == {
        "number": 1,
        "title": "Song 1",
        "description": LISTENER["description"],
        "genre": "folk",
        "tempo": 75,
        "tags": ["calm", "guitar"],
        "status": None,
    }
    assert not any(word in json.dumps(ready) for word in ("folk number", "G major", "harmonium"))
    assert len(language_model.texts) == 1


def add_old_songs(user: User, count: int) -> None:
    yesterday = datetime.now(UTC) - timedelta(days=1)

    for number in range(count):
        made_at = yesterday + timedelta(minutes=number)
        add_ready_song(user, title=f"Old {number}", lead="oud", created_at=made_at)


def test_the_question_has_the_place_and_the_styles_but_no_name_of_an_artist() -> None:
    user = add_user(language=Language.TURKISH)
    change_user(user, venue_type="cafe")

    for slug in ("bossa_nova", "tarkan"):
        save(UserStyle(user_id=user.id, slug=slug))

    ask_for_plan(sign_in(user))

    language_model = SampleLanguageModel(answer_with_ideas())
    make(language_model)
    question = json.loads(language_model.texts[0])

    assert question["place"] == "cafe"
    assert question["sections"] == 3
    assert question["favourite_styles"] == find_style_words(["bossa_nova", "tarkan"])
    assert "tarkan" not in language_model.texts[0].lower()


def test_the_question_has_the_last_songs_and_the_last_plans(maker: TestClient, user: User) -> None:
    add_old_songs(user, 20)
    ask_for_plan(maker)
    make(SampleLanguageModel(answer_with_ideas()))

    with engine.begin() as connection:
        connection.execute(sa.update(SavedPlan).values(state="working", ended_at=None))
        connection.execute(sa.text("DELETE FROM planned_songs WHERE number > 2"))

    language_model = SampleLanguageModel(refuse("artist_name"))
    make(language_model)

    planned = [
        {"title": f"Song {number}", "genre": "folk", "lead": "steel-string guitar"}
        for number in (1, 2)
    ]
    made = [
        {"title": f"Old {number}", "genre": "folk", "lead": "oud"} for number in range(19, 1, -1)
    ]

    assert json.loads(language_model.texts[0])["recent_songs"] == planned + made


def test_a_planned_song_that_was_made_counts_one_time(
    maker: TestClient, user: User, plan_address: str
) -> None:
    run(find_song(choose(maker, f"{plan_address}/songs/1")), SampleMusicService())

    with Session(engine) as session:
        recent = read_recent_songs(session, select_recent_songs(user.id))

    assert sorted(song.title for song in recent) == [f"Song {number}" for number in range(1, 6)]


@pytest.mark.parametrize(
    "wrong_answer",
    [
        "",
        "{}",
        answer_with(),
        answer_with_ideas(IDEAS[:4]),
        change_idea(title="song 1"),
        change_idea(style="folk number 1"),
        change_idea(genre="polka"),
    ],
    ids=["blank", "empty", "one", "four", "title", "style", "genre"],
)
def test_a_wrong_answer_is_asked_again_one_time(maker: TestClient, wrong_answer: str) -> None:
    ask_for_plan(maker)
    language_model = SampleLanguageModel(wrong_answer, answer_with_ideas())

    make(language_model)

    assert find_plan().state == "ready"
    assert len(language_model.texts) == 2
    assert [work.error for work in find_work(WorkKind.PLAN)] == [None, None]


@pytest.mark.parametrize(
    ("answers", "failure"),
    [
        ([refuse("artist_name")], "artist_name"),
        ([refuse("harmful_text")], "harmful_text"),
        (["", ""], "other"),
        ([LanguageModelRefused()], "other"),
        ([LanguageModelUnavailable()], "unavailable"),
    ],
)
def test_a_plan_that_does_not_work_ends_with_its_reason(
    maker: TestClient, answers: list[str | BaseException], failure: str
) -> None:
    plan_id = ask_for_plan(maker, wish="like someone famous")

    make(SampleLanguageModel(*answers))

    plan = maker.get(f"/api/plans/{plan_id}").json()

    assert (plan["state"], plan["failure"], plan["songs"]) == ("failed", failure, [])


def test_a_plan_without_a_text_service_is_not_available(
    maker: TestClient, run_waiting_tasks: RunTasks
) -> None:
    ask_for_plan(maker)

    run_waiting_tasks()

    assert find_plan().failure_reason == "unavailable"


class Crash(BaseException):
    pass


def test_a_plan_goes_on_after_a_crash(maker: TestClient) -> None:
    ask_for_plan(maker)

    with pytest.raises(Crash):
        make(SampleLanguageModel(Crash()))

    assert find_plan().state == "working"

    make(SampleLanguageModel(answer_with_ideas()))

    assert find_plan().state == "ready"
    assert [work.error for work in find_work(WorkKind.PLAN)] == [WorkError.INTERRUPTED, None]


def test_a_finished_plan_is_not_made_again(maker: TestClient) -> None:
    ask_for_plan(maker)
    language_model = SampleLanguageModel(answer_with_ideas())

    make(language_model)
    make(language_model)

    assert len(language_model.texts) == 1


def test_a_plan_that_lost_its_task_ends(
    maker: TestClient,
    start_periodic_task: Callable[[str], None],
    run_waiting_tasks: RunTasks,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def fail(*_: object) -> None:
        raise ZeroDivisionError

    monkeypatch.setattr(tasks, "make_plan", fail)
    ask_for_plan(maker)

    tasks.end_lost_plan(find_plan().id)
    assert find_plan().state == "working"

    run_waiting_tasks()
    assert find_plan().state == "working"

    start_periodic_task(take_care_of_plans.name)
    run_waiting_tasks()

    assert (find_plan().state, find_plan().failure_reason) == ("failed", "other")


def test_a_plan_of_a_stopped_worker_is_started_again(
    maker: TestClient,
    start_periodic_task: Callable[[str], None],
    run_waiting_tasks: RunTasks,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    language_model = SampleLanguageModel(answer_with_ideas())
    monkeypatch.setattr(tasks, "connect_song_planner", lambda _: language_model)
    ask_for_plan(maker)

    with engine.begin() as connection:
        connection.execute(
            sa.text(
                "WITH stopped AS (INSERT INTO procrastinate_workers (last_heartbeat)"
                " VALUES (now() - interval '1 hour') RETURNING id)"
                " UPDATE procrastinate_jobs SET status = 'doing',"
                " worker_id = (SELECT id FROM stopped) WHERE task_name = :name"
            ),
            {"name": make_waiting_plan.name},
        )

    start_periodic_task(run_lost_tasks_again.name)
    run_waiting_tasks()
    run_waiting_tasks()

    assert find_plan().state == "ready"


def test_a_person_can_ask_for_twenty_plans_in_an_hour(maker: TestClient) -> None:
    for _ in range(20):
        ask_for_plan(maker)

    assert maker.post("/api/plans", json=MOOD).json()["code"] == "too_many_attempts"


def choose(client: TestClient, address: str, **changes: object) -> dict[str, object]:
    answer = client.post(address, json={"request_id": str(uuid4())} | changes)

    assert answer.status_code == 202

    status: dict[str, object] = answer.json()

    return status


def find_song(status: dict[str, object]) -> Song:
    with Session(engine) as session:
        return session.scalars(sa.select(Song).where(Song.public_id == str(status["id"]))).one()


@pytest.mark.parametrize(
    ("changes", "title"),
    [
        ({}, "Song 2"),
        ({"title": "Benim Ezgim"}, "Benim Ezgim"),
        ({"description": LISTENER["description"]}, "Song 2"),
    ],
)
def test_a_planned_song_needs_no_new_question(
    maker: TestClient, plan_address: str, changes: dict[str, object], title: str
) -> None:
    status = choose(maker, f"{plan_address}/songs/2", **changes)

    assert (status["state"], status["title"]) == ("working", title)

    language_model, music = SampleLanguageModel(), SampleMusicService()
    song = run(find_song(status), music, language_model)

    assert (song.state, song.title, song.tempo) == ("ready", title, 80)
    assert (song.lead, song.new_description) == ("steel-string guitar", None)
    assert music.prompts == [song.prompt]
    assert "folk number 2, 80 BPM" in music.prompts[0]
    assert language_model.texts == []

    planned = maker.get(plan_address).json()["songs"]

    assert planned[1]["status"]["state"] == "ready"
    assert planned[1]["status"]["song"]["title"] == title
    assert [song["status"] for song in planned if song["number"] != 2] == [None] * 4


def test_a_changed_description_changes_the_planned_song(
    maker: TestClient, plan_address: str
) -> None:
    description = "Yavaş bir ney. " * 40
    status = choose(maker, f"{plan_address}/songs/1", description=description)

    language_model = SampleLanguageModel(answer_with(style="a slow ney"))
    music = SampleMusicService()
    song = run(find_song(status), music, language_model)

    question = json.loads(language_model.texts[0])
    present_song = question["change"]["present_song"]

    assert question["wish"] == "soft guitar"
    assert question["recipes"] == []
    assert question["change"]["new_description"] == description.strip()
    assert (present_song["title"], present_song["tempo"]) == ("Song 1", 75)
    assert "folk number 1, 75 BPM" in present_song["arrangement"]

    assert (song.state, song.title, song.new_description) == ("ready", "Song 1", None)
    assert "a slow ney, 72 BPM" in music.prompts[0]


def test_a_changed_description_is_used_after_a_pause_of_the_text_service(
    maker: TestClient, plan_address: str
) -> None:
    status = choose(maker, f"{plan_address}/songs/1", description="A slow ney.")
    music = SampleMusicService()

    with pytest.raises(TryAgainLater):
        run(find_song(status), music, SampleLanguageModel(LanguageModelUnavailable()))

    language_model = SampleLanguageModel()
    song = run(find_song(status), music, language_model)

    assert json.loads(language_model.texts[0])["change"]["new_description"] == "A slow ney."
    assert (song.state, len(music.prompts)) == ("ready", 1)


def test_a_name_in_a_changed_description_is_refused(maker: TestClient, plan_address: str) -> None:
    status = choose(maker, f"{plan_address}/songs/1", description="Like someone famous")

    music = SampleMusicService()
    song = run(find_song(status), music, SampleLanguageModel(refuse("artist_name")))

    assert (song.state, song.failure_reason) == ("failed", "artist_name")
    assert music.prompts == []


def test_the_same_request_gives_the_same_planned_song(maker: TestClient, plan_address: str) -> None:
    request_id = str(uuid4())
    address = f"{plan_address}/songs/1"

    first = choose(maker, address, request_id=request_id)
    maker.post(f"/api/songs/{first['id']}/cancel")
    newer = choose(maker, address)
    again = choose(maker, address, request_id=request_id)

    assert first["id"] == again["id"] != newer["id"]
    assert maker.get(plan_address).json()["songs"][0]["status"]["id"] == newer["id"]


def test_a_planned_song_is_made_one_time(maker: TestClient, plan_address: str) -> None:
    address = f"{plan_address}/songs/1"
    status = choose(maker, address)

    in_work = maker.post(address, json={"request_id": str(uuid4())})

    run(find_song(status), SampleMusicService(), SampleLanguageModel())

    ready = maker.post(address, json={"request_id": str(uuid4())})

    assert (in_work.status_code, in_work.json()["code"]) == (409, "song_already_chosen")
    assert (ready.status_code, ready.json()["code"]) == (409, "song_already_chosen")
    assert maker.get(plan_address).json()["songs"][0]["status"]["id"] == status["id"]


def test_a_planned_song_with_an_unknown_end_can_be_made_again(
    maker: TestClient, plan_address: str
) -> None:
    address = f"{plan_address}/songs/1"
    unknown = find_song(choose(maker, address))

    assert run(unknown, SampleMusicService(ResultUnknown())).state == "needs_review"

    again = choose(maker, address)

    assert again["state"] == "working"
    assert again["id"] != str(unknown.public_id)


def test_a_planned_song_and_the_deletion_of_the_account_do_not_stop_each_other(
    maker: TestClient, user: User, plan_address: str
) -> None:
    body = {"request_id": str(uuid4())}

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            leaving = lock_person(session, user.id)
            answer = threads.submit(maker.post, f"{plan_address}/songs/1", json=body)

            wait_until(lambda: count_waiting_connections() == 1)

            delete_person(session, leaving)

        assert answer.result(10).status_code == 404


def test_a_planned_song_counts_for_the_day(maker: TestClient, plan_address: str) -> None:
    write_site_choices(songs_each_day=1)
    choose(maker, f"{plan_address}/songs/1")

    answer = maker.post(f"{plan_address}/songs/2", json={"request_id": str(uuid4())})

    assert (answer.status_code, answer.json()["code"]) == (409, "songs_used_up")
    assert maker.get(plan_address).json()["songs"][1]["status"] is None


def test_a_deleted_song_leaves_its_plan(maker: TestClient, user: User, plan_address: str) -> None:
    song = add_ready_song(user)

    with engine.begin() as connection:
        connection.execute(
            sa.text("UPDATE planned_songs SET song_id = :id WHERE number = 1"), {"id": song.id}
        )

    assert maker.get(plan_address).json()["songs"][0]["status"]["state"] == "ready"

    maker.delete(f"/api/songs/{song.public_id}")

    assert maker.get(plan_address).json()["songs"][0]["status"] is None


@pytest.mark.parametrize("number", [0, 6, -1, 10**12])
def test_a_plan_has_only_five_numbers(maker: TestClient, plan_address: str, number: int) -> None:
    body = {"request_id": str(uuid4())}

    assert maker.post(f"{plan_address}/songs/{number}", json=body).status_code == 404


def test_a_plan_in_work_has_no_songs_to_choose(maker: TestClient) -> None:
    address = f"/api/plans/{ask_for_plan(maker)}/songs/1"

    assert maker.post(address, json={"request_id": str(uuid4())}).status_code == 404


def test_nobody_opens_the_plan_of_another_person(
    client: TestClient, other_user: User, plan_address: str
) -> None:
    other = sign_in(other_user)
    body = {"request_id": str(uuid4())}

    assert other.get(plan_address).status_code == 404
    assert other.post(f"{plan_address}/songs/1", json=body).status_code == 404
    assert client.get(plan_address).status_code == 401
    assert client.post(f"{plan_address}/songs/1", json=body).status_code == 401
    assert client.post("/api/plans", json=MOOD).status_code == 401
