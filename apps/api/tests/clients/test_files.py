from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.clients.files import delete_files_later
from app.clients.models import UnusedFile
from app.clients.storage import FileType, create_file_name, read_file, save_file
from app.clients.tasks import delete_unused_files, delete_unused_files_again
from app.core.database import engine

type RunTasks = Callable[[], None]

pytestmark = pytest.mark.usefixtures("empty_queue")


def add_file(name: str | None = None) -> str:
    name = name or create_file_name()
    save_file(name, b"content", FileType.WEBP)

    return name


def delete_later(*names: str) -> None:
    with Session(engine) as session, session.begin():
        delete_files_later(session, names)


def find_unused_files() -> set[str]:
    with Session(engine) as session:
        return set(session.scalars(sa.select(UnusedFile.name)))


def make_hours_pass() -> None:
    with engine.begin() as connection:
        connection.execute(
            sa.update(UnusedFile).values(created_at=datetime.now(UTC) - timedelta(hours=2))
        )


def test_unused_files_are_deleted_after_the_commit(run_waiting_tasks: RunTasks) -> None:
    unused, used = [add_file(), add_file()], add_file()

    delete_later(*unused)
    assert read_file(unused[0]) == b"content"

    run_waiting_tasks()

    assert [read_file(name) for name in unused] == [None, None]
    assert read_file(used) == b"content"


def test_a_change_that_is_not_saved_deletes_no_file(run_waiting_tasks: RunTasks) -> None:
    name = add_file()

    with Session(engine) as session:
        delete_files_later(session, [name])
        session.rollback()

    run_waiting_tasks()

    assert read_file(name) == b"content"


def test_a_file_that_arrives_late_is_deleted_at_night(
    run_waiting_tasks: RunTasks, start_periodic_task: Callable[[str], None]
) -> None:
    name = create_file_name()

    delete_later(name)
    run_waiting_tasks()
    assert find_unused_files() == {name}

    add_file(name)
    make_hours_pass()
    start_periodic_task(delete_unused_files_again.name)
    run_waiting_tasks()

    assert read_file(name) is None
    assert find_unused_files() == set()


def test_no_file_needs_no_task(find_task_states: Callable[[str], list[str]]) -> None:
    delete_later()

    assert find_task_states(delete_unused_files.name) == []
