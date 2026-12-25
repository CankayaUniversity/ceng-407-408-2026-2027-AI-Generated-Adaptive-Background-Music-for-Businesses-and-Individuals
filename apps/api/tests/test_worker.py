import inspect
import multiprocessing
import time
from collections.abc import Callable, Iterator
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from procrastinate.exceptions import AlreadyEnqueued
from procrastinate.periodic import PeriodicDeferrer
from procrastinate.tasks import Task

from app.admin.tasks import encrypt_saved_keys_again
from app.auth.tasks import delete_ended_links_and_sessions
from app.clients.tasks import delete_unused_files_again
from app.core.modules import import_modules
from app.core.queue import NoLiveWorkerError, Queue, check_workers, queue
from app.core.tasks import clean_up, run_lost_tasks_again
from app.plans.tasks import take_care_of_plans
from app.playlists.tasks import delete_old_playlists
from app.songs.tasks import take_care_of_songs
from app.worker import main

SECONDS_TO_WAIT = 30
TURKEY = ZoneInfo("Europe/Istanbul")

NIGHTLY_TASKS = [
    clean_up,
    delete_ended_links_and_sessions,
    delete_old_playlists,
    delete_unused_files_again,
    encrypt_saved_keys_again,
]
TASKS_OF_EVERY_FIVE_MINUTES = [run_lost_tasks_again, take_care_of_plans, take_care_of_songs]


def find_own_tasks() -> list[Task[..., object, ...]]:
    import_modules("tasks.py")

    return [task for task in set(queue.tasks.values()) if task.func.__module__.startswith("app.")]


def wait_until(is_done: Callable[[], bool]) -> None:
    deadline = time.monotonic() + SECONDS_TO_WAIT

    while not is_done():
        assert time.monotonic() < deadline

        time.sleep(0.1)


def has_live_worker() -> bool:
    try:
        check_workers()
    except NoLiveWorkerError:
        return False

    return True


@pytest.fixture
def worker() -> Iterator[multiprocessing.process.BaseProcess]:
    process = multiprocessing.get_context("spawn").Process(target=main)
    process.start()

    yield process

    process.kill()
    process.join()


def test_songs_have_three_places_and_all_other_tasks_have_four(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    places: dict[Queue, int] = {}

    async def record_start(*, queues: list[Queue], concurrency: int, **_: object) -> None:
        places.update(dict.fromkeys(queues, concurrency))

    monkeypatch.setattr(queue, "run_worker_async", record_start)

    main()

    assert places == {Queue.TEXT: 4, Queue.MUSIC: 3, Queue.MAIL: 4, Queue.CARE: 4}


@pytest.mark.parametrize("task", find_own_tasks(), ids=lambda task: task.name)
def test_a_task_takes_only_numbers_and_returns_nothing(task: Task[..., object, ...]) -> None:
    signature = inspect.signature(task.func)
    values = list(signature.parameters.values())[int(task.pass_context) :]
    unnamed = [value for value in values if value.kind != inspect.Parameter.KEYWORD_ONLY]

    assert [value for value in values if value.annotation is not int] == []
    assert [value.name for value in unnamed if value.name != "timestamp"] == []
    assert signature.return_annotation is None


@pytest.mark.parametrize("task", find_own_tasks(), ids=lambda task: task.name)
def test_a_task_waits_in_a_queue_that_the_worker_serves(task: Task[..., object, ...]) -> None:
    assert task.queue in Queue


def find_last_start(task_name: str, now: datetime) -> datetime:
    deferrer = PeriodicDeferrer(registry=queue.periodic_registry, **queue.periodic_defaults)

    starts = {
        periodic.task.name: datetime.fromtimestamp(timestamp, now.tzinfo)
        for periodic, timestamp in deferrer.get_previous_tasks(at=now.timestamp())
    }

    return starts[task_name]


@pytest.mark.parametrize("task", NIGHTLY_TASKS, ids=lambda task: task.name)
def test_a_night_that_was_slept_through_is_done_at_the_next_start(
    task: Task[..., object, ...],
) -> None:
    noon = datetime(2026, 5, 1, 12, tzinfo=TURKEY)

    assert find_last_start(task.name, noon) == datetime(2026, 5, 1, 5, tzinfo=TURKEY)


@pytest.mark.parametrize("task", TASKS_OF_EVERY_FIVE_MINUTES, ids=lambda task: task.name)
def test_lost_work_is_looked_for_every_five_minutes(task: Task[..., object, ...]) -> None:
    now = datetime(2026, 5, 1, 12, 9, tzinfo=TURKEY)

    assert find_last_start(task.name, now) == now.replace(minute=5)


@pytest.mark.usefixtures("empty_queue")
@pytest.mark.parametrize(
    "task", [*NIGHTLY_TASKS, *TASKS_OF_EVERY_FIVE_MINUTES], ids=lambda task: task.name
)
def test_a_care_task_waits_only_one_time(
    task: Task[..., object, ...],
    start_periodic_task: Callable[[str], None],
) -> None:
    start_periodic_task(task.name)

    with pytest.raises(AlreadyEnqueued):
        start_periodic_task(task.name)

    assert task.queue == Queue.CARE


@pytest.mark.usefixtures("empty_queue")
def test_the_worker_does_tasks_until_it_is_asked_to_stop(
    worker: multiprocessing.process.BaseProcess,
    find_task_states: Callable[[str], list[str]],
) -> None:
    wait_until(lambda: find_task_states(clean_up.name) == ["succeeded"])

    assert has_live_worker()

    worker.terminate()
    worker.join(SECONDS_TO_WAIT)

    assert worker.exitcode == 0
    assert not has_live_worker()
