import json
import logging
import multiprocessing
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from pathlib import Path
from time import monotonic, sleep
from uuid import uuid4

import pytest
import sqlalchemy as sa
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.admin.schemas import NewMusicSettings
from app.admin.service import save_provider
from app.clients.language_model import LanguageModelUnavailable
from app.clients.music.service import PromptRefused, ServiceBusy
from app.clients.storage import FileType, create_file_name, read_file, save_file
from app.core.database import engine
from app.core.logs import JsonFormatter
from app.core.tasks import run_lost_tasks_again
from app.songs import care, making, tasks
from app.songs.lock import lock_song
from app.songs.models import FailureReason, Song, SongState, Work, WorkError, WorkKind
from app.songs.schemas import NewSong
from app.songs.service import create_song
from app.songs.tasks import make_waiting_song, take_care_of_songs
from tests.songs.samples import (
    GOOD_AUDIO,
    PRICE,
    SampleLanguageModel,
    SampleMusicService,
    add_song,
    answer_with,
    cancel,
    count_waiting_connections,
    find_song,
    find_work,
)
from tests.songs.worker_that_waits import work_until_killed

type UseServices = Callable[[SampleLanguageModel, SampleMusicService], None]
type FindTaskStates = Callable[[str], list[str]]
type RunTasks = Callable[[], None]
type StartTask = Callable[[str], None]

pytestmark = pytest.mark.usefixtures(
    "empty_queue", "empty_songs", "empty_providers", "large_budget"
)


@pytest.fixture
def use_services(monkeypatch: pytest.MonkeyPatch) -> UseServices:
    def use(language_model: SampleLanguageModel, music: SampleMusicService) -> None:
        monkeypatch.setattr(tasks, "connect_language_model", lambda _: language_model)
        monkeypatch.setattr(tasks, "connect_music_service", lambda _: music)

    return use


@pytest.fixture
def take_care(start_periodic_task: StartTask, run_waiting_tasks: RunTasks) -> RunTasks:
    def take() -> None:
        start_periodic_task(take_care_of_songs.name)
        run_waiting_tasks()

    return take


def change(query: str, **values: object) -> None:
    with engine.begin() as connection:
        connection.execute(sa.text(query), values)


def lose_tasks() -> None:
    change("DELETE FROM procrastinate_jobs")


def find_seconds_to_wait() -> float:
    query = sa.text(
        "SELECT extract(epoch FROM scheduled_at - now())::float8 AS seconds"
        " FROM procrastinate_jobs WHERE status = 'todo'"
    )

    with engine.connect() as connection:
        return float(connection.execute(query).one().seconds)


def end_the_wait() -> None:
    change("UPDATE procrastinate_jobs SET scheduled_at = now() WHERE status = 'todo'")


def add_music_work(song: Song, cost: Decimal) -> None:
    with Session(engine) as session, session.begin():
        session.add(
            Work(
                song_id=song.id,
                kind=WorkKind.MUSIC,
                service="sample",
                model="music-1",
                cost=cost,
            )
        )


def test_a_song_goes_through_the_queue(
    use_services: UseServices, run_waiting_tasks: RunTasks, find_task_states: FindTaskStates
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    song = add_song()

    assert find_task_states(make_waiting_song.name) == ["todo"]

    run_waiting_tasks()

    assert find_song(song).state is SongState.READY
    assert find_task_states(make_waiting_song.name) == ["succeeded"]


def make_new_song() -> NewSong:
    return NewSong.model_validate(
        {
            "request_id": uuid4(),
            "valence": 0,
            "texture": 0,
            "energy": 0,
            "instrumental": True,
            "title_language": "en",
        }
    )


def test_the_same_request_adds_one_task(find_task_states: FindTaskStates) -> None:
    new_song = make_new_song()

    def create(_: int) -> int:
        with Session(engine) as session:
            return create_song(session, new_song).id

    with ThreadPoolExecutor(max_workers=4) as threads:
        ids = set(threads.map(create, range(8)))

    assert len(ids) == 1
    assert find_task_states(make_waiting_song.name) == ["todo"]


def test_a_song_that_is_not_saved_has_no_task(
    monkeypatch: pytest.MonkeyPatch, find_task_states: FindTaskStates
) -> None:
    def fail() -> None:
        raise ZeroDivisionError

    with Session(engine) as session:
        monkeypatch.setattr(session, "commit", fail)

        with pytest.raises(ZeroDivisionError):
            create_song(session, make_new_song())

    assert find_task_states(make_waiting_song.name) == []
    assert care.find_open_songs() == []


def test_a_busy_service_is_asked_again_after_longer_waits(
    use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    music = SampleMusicService(ServiceBusy(), ServiceBusy())
    use_services(SampleLanguageModel(), music)
    song = add_song()

    run_waiting_tasks()
    assert 50 < find_seconds_to_wait() <= 60

    end_the_wait()
    run_waiting_tasks()
    assert 290 < find_seconds_to_wait() <= 300

    end_the_wait()
    run_waiting_tasks()
    assert find_song(song).state is SongState.READY
    assert len(music.prompts) == 3


def test_a_service_that_stays_busy_ends_the_song_after_three_tries(
    use_services: UseServices, run_waiting_tasks: RunTasks, find_task_states: FindTaskStates
) -> None:
    music = SampleMusicService(*[ServiceBusy() for _ in range(5)])
    use_services(SampleLanguageModel(), music)
    song = add_song()

    for _ in range(4):
        run_waiting_tasks()
        end_the_wait()

    assert find_song(song).state is SongState.FAILED
    assert len(music.prompts) == 3
    assert find_task_states(make_waiting_song.name) == ["succeeded"]


def is_unavailable(song: Song) -> bool:
    found = find_song(song)

    return found.state is SongState.FAILED and found.failure_reason is FailureReason.UNAVAILABLE


def test_missing_settings_end_the_song_without_a_request(run_waiting_tasks: RunTasks) -> None:
    song = add_song()

    run_waiting_tasks()

    assert is_unavailable(song)
    assert find_work(WorkKind.PLAN) == find_work(WorkKind.MUSIC) == []


def test_a_missing_language_model_ends_the_song_without_a_request(
    run_waiting_tasks: RunTasks,
) -> None:
    settings = NewMusicSettings.model_validate(
        {
            "kind": "music",
            "service": "elevenlabs",
            "model": "music-1",
            "key": SecretStr("example-key-1234"),
        }
    )

    with Session(engine) as session:
        save_provider(session, settings)

    song = add_song()

    run_waiting_tasks()

    assert is_unavailable(song)
    assert find_work(WorkKind.PLAN) == find_work(WorkKind.MUSIC) == []


def test_missing_settings_do_not_lose_a_paid_song(run_waiting_tasks: RunTasks) -> None:
    paid, saved = add_song(), add_song()
    file_name = create_file_name()
    save_file(file_name, GOOD_AUDIO, FileType.MP3)
    add_music_work(paid, PRICE)
    change("UPDATE songs SET state = 'working', started_at = now()")
    change(
        "UPDATE songs SET title = 'Rain', service_song_id = 's', real_length_ms = 30000,"
        " file_name = :name WHERE id = :id",
        name=file_name,
        id=saved.id,
    )

    run_waiting_tasks()

    assert find_song(paid).state is SongState.NEEDS_REVIEW
    assert find_song(saved).state is SongState.READY


@pytest.mark.parametrize("budget", ["0.07", None])
def test_a_small_budget_ends_the_song_without_a_request(
    use_services: UseServices,
    run_waiting_tasks: RunTasks,
    set_budget: Callable[[str | None], None],
    budget: str | None,
) -> None:
    set_budget(budget)
    language_model, music = SampleLanguageModel(), SampleMusicService()
    use_services(language_model, music)
    song = add_song()

    run_waiting_tasks()

    assert is_unavailable(song)
    assert language_model.texts == music.prompts == []


def wait_until(is_done: Callable[[], bool]) -> None:
    last_time = monotonic() + 30

    while not is_done():
        assert monotonic() < last_time

        sleep(0.1)


def kill_worker_during_the_paid_request(requests_file: Path) -> None:
    process = multiprocessing.get_context("spawn").Process(
        target=work_until_killed, args=(requests_file,)
    )
    process.start()

    try:
        wait_until(requests_file.exists)
    finally:
        process.kill()
        process.join()


def test_a_killed_worker_makes_no_second_paid_request(
    tmp_path: Path,
    use_services: UseServices,
    start_periodic_task: StartTask,
    run_waiting_tasks: RunTasks,
) -> None:
    requests_file = tmp_path / "requests"
    song = add_song()

    kill_worker_during_the_paid_request(requests_file)

    assert find_song(song).state is SongState.WORKING

    music = SampleMusicService()
    use_services(SampleLanguageModel(), music)
    change("UPDATE procrastinate_workers SET last_heartbeat = now() - interval '1 hour'")
    change("DELETE FROM procrastinate_jobs WHERE queue_name = 'care'")
    start_periodic_task(run_lost_tasks_again.name)
    run_waiting_tasks()
    run_waiting_tasks()

    assert find_song(song).state is SongState.NEEDS_REVIEW
    assert music.prompts == []
    assert requests_file.read_text(encoding="utf-8") == "request\n"

    [paid] = find_work(WorkKind.MUSIC)

    assert (paid.error, paid.cost) == (WorkError.INTERRUPTED, PRICE)


def test_a_song_without_a_task_goes_on(use_services: UseServices, take_care: RunTasks) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    song = add_song()
    lose_tasks()

    take_care()

    found = find_song(song)

    assert found.state is SongState.READY
    assert found.restarts == 1


@pytest.mark.parametrize("status", ["todo", "doing"])
def test_a_song_with_an_open_task_is_left_alone(status: str) -> None:
    song = add_song()
    change("UPDATE procrastinate_jobs SET status = CAST(:s AS procrastinate_job_status)", s=status)

    tasks.rescue_song(song.id)

    assert find_song(song).restarts == 0


def test_a_song_in_work_without_a_task_is_left_alone(find_task_states: FindTaskStates) -> None:
    song = add_song()
    lose_tasks()

    with lock_song(song.id) as is_locked:
        assert is_locked

        tasks.rescue_song(song.id)

    assert find_song(song).restarts == 0
    assert find_task_states(make_waiting_song.name) == []

    tasks.rescue_song(song.id)

    assert find_song(song).restarts == 1


def test_a_song_that_ends_while_the_care_waits_is_left_alone(
    find_task_states: FindTaskStates,
) -> None:
    song = add_song()
    lose_tasks()

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            session.get_one(Song, song.id, with_for_update=True)
            rescue = threads.submit(tasks.rescue_song, song.id)
            wait_until(lambda: count_waiting_connections() == 1)
            session.execute(
                sa.update(Song)
                .where(Song.id == song.id)
                .values(state=SongState.CANCELED, ended_at=sa.func.now())
            )

        rescue.result(10)

    assert find_song(song).restarts == 0
    assert find_task_states(make_waiting_song.name) == []


def fail_always(*_: object) -> None:
    raise ZeroDivisionError


@pytest.fixture
def stop_always(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(tasks, "make_song", fail_always)


@pytest.mark.usefixtures("stop_always")
@pytest.mark.parametrize(
    ("cost", "state", "reason"),
    [
        (None, SongState.FAILED, FailureReason.OTHER),
        (Decimal(0), SongState.FAILED, FailureReason.OTHER),
        (PRICE, SongState.NEEDS_REVIEW, None),
    ],
    ids=["no request", "refused request", "paid request"],
)
def test_a_song_that_always_stops_ends_after_three_restarts(
    take_care: RunTasks,
    find_task_states: FindTaskStates,
    cost: Decimal | None,
    state: SongState,
    reason: FailureReason | None,
) -> None:
    song = add_song()

    if cost is not None:
        add_music_work(song, cost)

    for _ in range(3):
        take_care()

    assert find_song(song).state is SongState.WAITING
    assert find_song(song).restarts == 3

    for _ in range(2):
        take_care()

    found = find_song(song)

    assert (found.state, found.failure_reason) == (state, reason)
    assert find_task_states(make_waiting_song.name) == ["failed"] * 4


def test_an_error_with_one_song_does_not_stop_the_others(
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
    use_services: UseServices,
    take_care: RunTasks,
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    broken, lost = add_song(), add_song()
    lose_tasks()
    rescue_song = tasks.rescue_song

    def fail_for_one(song_id: int) -> None:
        if song_id == broken.id:
            raise ZeroDivisionError

        rescue_song(song_id)

    monkeypatch.setattr(tasks, "rescue_song", fail_for_one)

    take_care()

    assert find_song(broken).state is SongState.WAITING
    assert find_song(lost).state is SongState.READY

    [record] = [record for record in caplog.records if record.name == care.__name__]
    line = json.loads(JsonFormatter().format(record))

    assert line["details"] == {"song_id": broken.id}
    assert line["errors"][0]["type"] == "builtins.ZeroDivisionError"


def cancel_with_audio() -> tuple[Song, str]:
    song = add_song()
    file_name = create_file_name()
    save_file(file_name, GOOD_AUDIO, FileType.MP3)
    change("UPDATE songs SET file_name = :name WHERE id = :id", name=file_name, id=song.id)
    cancel(song)

    return song, file_name


def test_the_audio_of_a_canceled_song_is_deleted(take_care: RunTasks) -> None:
    song, file_name = cancel_with_audio()
    lose_tasks()

    with lock_song(song.id):
        take_care()

        assert read_file(file_name) == GOOD_AUDIO

    take_care()

    assert read_file(file_name) is None
    assert find_song(song).file_name is None


def test_no_row_is_locked_while_a_file_is_deleted(monkeypatch: pytest.MonkeyPatch) -> None:
    song, _ = cancel_with_audio()
    deleted: list[str] = []

    def delete(name: str) -> None:
        with Session(engine) as session:
            session.get_one(Song, song.id, with_for_update={"nowait": True})

        deleted.append(name)

    monkeypatch.setattr(making, "delete_file", delete)

    care.delete_leftover_audio(song.id)

    assert len(deleted) == 1


def test_the_logs_have_no_text_of_the_song(
    caplog: pytest.LogCaptureFixture,
    use_services: UseServices,
    run_waiting_tasks: RunTasks,
) -> None:
    caplog.set_level(logging.INFO)
    prompt = "Secret folk at 72 BPM."
    use_services(
        SampleLanguageModel(
            LanguageModelUnavailable("private wish"),
            answer_with(prompt=prompt),
            answer_with(title="Second Rain", prompt=prompt),
        ),
        SampleMusicService(PromptRefused(None), ValueError(prompt)),
    )

    for _ in range(3):
        add_song(wish="private wish")
        run_waiting_tasks()

    lines = [JsonFormatter().format(record) for record in caplog.records]

    assert any(make_waiting_song.name in line for line in lines)
    assert any("ValueError" in line for line in lines)
    assert [line for line in lines if "private wish" in line or prompt in line] == []
