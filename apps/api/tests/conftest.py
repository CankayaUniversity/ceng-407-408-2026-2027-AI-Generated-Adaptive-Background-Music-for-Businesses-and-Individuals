import importlib
from collections.abc import Callable, Iterator
from decimal import Decimal
from functools import cache
from pathlib import Path

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.admin.schemas import ChangedBudget
from app.admin.service import save_budget
from app.auth import tasks as mail_tasks
from app.core import config, security
from app.core.database import engine
from app.core.modules import import_modules
from app.core.queue import Queue, queue
from app.users.models import User
from app.users.schemas import Role
from tests.samples import SampleMailSender, add_mail_server, add_user, visit
from tests.songs.samples import save_music_settings

import_modules("models.py")


@pytest.fixture
def client() -> TestClient:
    return visit()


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


@cache
def write_deletion_of_all_rows() -> str:
    tables = set(sa.inspect(engine).get_table_names()) - {"admin_door", "alembic_version"}

    return ";".join(str(sa.delete(sa.table(table))) for table in sorted(tables))


def remove_all_rows() -> None:
    with engine.begin() as connection:
        connection.execute(sa.text("SET LOCAL session_replication_role = replica"))
        connection.execute(sa.text(write_deletion_of_all_rows()))


@pytest.fixture
def empty_database() -> Iterator[None]:
    remove_all_rows()

    yield

    remove_all_rows()


@pytest.fixture
def user(empty_database: None) -> User:
    del empty_database

    return add_user()


@pytest.fixture
def other_user(empty_database: None) -> User:
    del empty_database

    return add_user(name="Deniz Kaya")


@pytest.fixture
def moderator(empty_database: None) -> User:
    del empty_database

    return add_user(name="Mert Demir", role=Role.MODERATOR)


@pytest.fixture
def admin(empty_database: None) -> User:
    del empty_database

    return add_user(name="Ada Aksoy", role=Role.ADMIN)


@pytest.fixture
def set_budget(empty_database: None) -> Callable[[str | None], None]:
    del empty_database

    def set_to(dollars: str | None) -> None:
        budget = None if dollars is None else Decimal(dollars)

        with Session(engine) as session:
            save_budget(session, ChangedBudget(monthly_budget=budget))

    return set_to


@pytest.fixture
def large_budget(set_budget: Callable[[str | None], None]) -> None:
    set_budget("1000")


@pytest.fixture
def music_settings(empty_database: None) -> None:
    del empty_database

    save_music_settings(songs_at_once=3)


@pytest.fixture
def empty_queue(empty_database: None, monkeypatch: pytest.MonkeyPatch) -> None:
    del empty_database

    monkeypatch.setattr(queue, "tasks", dict(queue.tasks))


@pytest.fixture
def mail_sender(empty_queue: None, monkeypatch: pytest.MonkeyPatch) -> SampleMailSender:
    del empty_queue

    sender = SampleMailSender()
    add_mail_server()

    monkeypatch.setattr(mail_tasks, "connect_mail_sender", lambda _: sender)

    return sender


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
