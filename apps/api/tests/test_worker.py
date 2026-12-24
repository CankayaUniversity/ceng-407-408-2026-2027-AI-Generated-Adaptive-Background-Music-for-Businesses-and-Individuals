import inspect
import multiprocessing
import time
from collections.abc import Callable, Iterator
from importlib import import_module
from pathlib import Path

import pytest
from procrastinate.tasks import Task

from app.core.queue import NoLiveWorkerError, Queue, check_workers, queue
from app.core.tasks import clean_up
from app.worker import TASK_MODULES, main

API_FOLDER = Path(__file__).parents[1]
SECONDS_TO_WAIT = 30


def find_own_tasks() -> list[Task[..., object, ...]]:
    for module in TASK_MODULES:
        import_module(module)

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


def test_the_worker_knows_each_task_module() -> None:
    known_files = {module.replace(".", "/") + ".py" for module in TASK_MODULES}
    task_files = {
        file.relative_to(API_FOLDER).as_posix() for file in (API_FOLDER / "app").rglob("tasks.py")
    }

    assert known_files == task_files


def test_the_worker_serves_each_queue_with_four_tasks_at_a_time(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    starts: list[dict[str, object]] = []

    def record_start(**options: object) -> None:
        starts.append(options)

    monkeypatch.setattr(queue, "run_worker", record_start)

    main()

    assert starts == [{"queues": list(Queue), "concurrency": 4}]


@pytest.mark.parametrize("task", find_own_tasks(), ids=lambda task: task.name)
def test_a_task_takes_only_numbers_and_returns_nothing(task: Task[..., object, ...]) -> None:
    signature = inspect.signature(task.func)
    values = list(signature.parameters.values())[int(task.pass_context) :]
    unnamed = [value for value in values if value.kind != inspect.Parameter.KEYWORD_ONLY]

    assert [value for value in values if value.annotation is not int] == []
    assert [value.name for value in unnamed if value.name != "timestamp"] == []
    assert signature.return_annotation is None


@pytest.mark.usefixtures("empty_queue")
def test_the_worker_does_tasks_until_it_is_asked_to_stop(
    worker: multiprocessing.process.BaseProcess,
    start_periodic_task: Callable[[str], None],
    find_task_states: Callable[[str], list[str]],
) -> None:
    wait_until(has_live_worker)

    start_periodic_task(clean_up.name)

    wait_until(lambda: "succeeded" in find_task_states(clean_up.name))

    worker.terminate()
    worker.join(SECONDS_TO_WAIT)

    assert worker.exitcode == 0
    assert not has_live_worker()
