from collections.abc import Callable, Iterator

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient

from app.core.database import engine
from app.core.queue import queue
from app.main import app


@pytest.fixture
def client() -> TestClient:
    return TestClient(app, client=("203.0.113.7", 50000))


def remove_all_tasks_and_workers() -> None:
    with engine.begin() as connection:
        connection.execute(sa.text("TRUNCATE procrastinate_jobs, procrastinate_workers CASCADE"))


@pytest.fixture
def empty_queue(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setattr(queue, "tasks", dict(queue.tasks))
    remove_all_tasks_and_workers()

    yield

    remove_all_tasks_and_workers()


@pytest.fixture
def add_worker() -> Callable[[int], None]:
    def add(seconds_since_the_last_sign: int) -> None:
        query = sa.text(
            "INSERT INTO procrastinate_workers (last_heartbeat)"
            " VALUES (now() - make_interval(secs => :seconds))"
        )

        with engine.begin() as connection:
            connection.execute(query, {"seconds": seconds_since_the_last_sign})

    return add


@pytest.fixture
def run_waiting_tasks() -> Callable[[], None]:
    def run() -> None:
        queue.run_worker(wait=False, install_signal_handlers=False, listen_notify=False)

    return run


@pytest.fixture
def start_periodic_task() -> Callable[[str], None]:
    def start(task_name: str) -> None:
        with queue.open():
            queue.configure_task(task_name).defer(timestamp=0)

    return start


@pytest.fixture
def find_task_states() -> Callable[[str], list[str]]:
    def find(task_name: str) -> list[str]:
        query = sa.text("SELECT status FROM procrastinate_jobs WHERE task_name = :name ORDER BY id")

        with engine.connect() as connection:
            return list(connection.scalars(query, {"name": task_name}))

    return find
