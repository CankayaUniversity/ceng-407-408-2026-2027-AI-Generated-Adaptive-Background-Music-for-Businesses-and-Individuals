import importlib
from collections.abc import Callable, Iterator
from decimal import Decimal
from pathlib import Path

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.admin.models import Provider, SavedKey, SiteSettings
from app.admin.schemas import BudgetSettings
from app.admin.service import save_budget
from app.core import config, security
from app.core.database import Base, engine
from app.core.models import Attempt
from app.core.queue import Queue, queue
from app.main import app
from app.songs.models import Song, Work


@pytest.fixture
def client() -> TestClient:
    return TestClient(app, client=("203.0.113.7", 50000))


@pytest.fixture
def start_with_keys(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[Callable[..., None]]:
    def start(*lines: str | None) -> None:
        keys_file = tmp_path / "encryption_keys"
        keys_file.unlink(missing_ok=True)

        if None not in lines:
            keys_file.write_text("".join(f"{line}\n" for line in lines), encoding="utf-8")

        monkeypatch.setattr(config, "SECRETS_FOLDER", tmp_path)
        importlib.reload(security)

    yield start

    monkeypatch.undo()
    importlib.reload(security)


def keep_table_empty(model: type[Base]) -> Iterator[None]:
    with engine.begin() as connection:
        connection.execute(sa.delete(model))

    yield

    with engine.begin() as connection:
        connection.execute(sa.delete(model))


@pytest.fixture
def empty_attempts() -> Iterator[None]:
    yield from keep_table_empty(Attempt)


@pytest.fixture
def empty_saved_keys() -> Iterator[None]:
    yield from keep_table_empty(SavedKey)


@pytest.fixture
def empty_providers(empty_saved_keys: None) -> Iterator[None]:
    del empty_saved_keys

    yield from keep_table_empty(Provider)


@pytest.fixture
def empty_site_settings() -> Iterator[None]:
    yield from keep_table_empty(SiteSettings)


@pytest.fixture
def set_budget(empty_site_settings: None) -> Callable[[str | None], None]:
    del empty_site_settings

    def set_to(dollars: str | None) -> None:
        budget = None if dollars is None else Decimal(dollars)

        with Session(engine) as session:
            save_budget(session, BudgetSettings(monthly_budget=budget))

    return set_to


@pytest.fixture
def large_budget(set_budget: Callable[[str | None], None]) -> None:
    set_budget("1000")


def remove_all_tasks_and_workers() -> None:
    with engine.begin() as connection:
        connection.execute(sa.text("TRUNCATE procrastinate_jobs, procrastinate_workers CASCADE"))


def remove_all_songs() -> None:
    remove_all_tasks_and_workers()

    with engine.begin() as connection:
        connection.execute(sa.delete(Work))
        connection.execute(sa.delete(Song))


@pytest.fixture
def empty_songs() -> Iterator[None]:
    remove_all_songs()

    yield

    remove_all_songs()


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
def run_waiting_tasks(monkeypatch: pytest.MonkeyPatch) -> Callable[[], None]:
    def run() -> None:
        with monkeypatch.context() as without_periodic_tasks:
            without_periodic_tasks.setattr(queue.periodic_registry, "periodic_tasks", {})

            queue.run_worker(
                queues=list(Queue), wait=False, install_signal_handlers=False, listen_notify=False
            )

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
