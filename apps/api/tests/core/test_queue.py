from collections.abc import Callable

import pytest
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.queue import (
    MissingConnectionError,
    NoLiveWorkerError,
    PositionalValueError,
    Queue,
    add_task,
    check_workers,
    queue,
)

pytestmark = pytest.mark.usefixtures("empty_queue")


@pytest.mark.parametrize("name", Queue)
def test_one_run_of_the_worker_does_the_task_of_each_queue(
    name: Queue,
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
) -> None:
    done_songs: list[int] = []

    @queue.task(name="example", queue=name)
    def example(*, song_id: int) -> None:
        done_songs.append(song_id)

    with Session(engine) as session, session.begin():
        add_task(session, example, song_id=7)

    run_waiting_tasks()

    assert done_songs == [7]
    assert find_task_states("example") == ["succeeded"]


@pytest.mark.parametrize(
    ("end_transaction", "states"),
    [(Session.commit, ["todo"]), (Session.rollback, [])],
    ids=["commit", "rollback"],
)
def test_a_task_lives_and_dies_with_the_transaction_of_the_data(
    end_transaction: Callable[[Session], None],
    states: list[str],
    find_task_states: Callable[[str], list[str]],
) -> None:
    @queue.task(name="example")
    def example(*, song_id: int) -> None:
        pass

    with Session(engine) as session:
        add_task(session, example, song_id=7)

        assert find_task_states("example") == []

        end_transaction(session)

    assert find_task_states("example") == states


def test_a_task_is_never_added_outside_the_transaction(
    monkeypatch: pytest.MonkeyPatch,
    find_task_states: Callable[[str], list[str]],
) -> None:
    @queue.task(name="example")
    def example(*, song_id: int) -> None:
        pass

    with Session(engine) as session:
        connection_type = type(session.connection().connection)
        monkeypatch.setattr(connection_type, "driver_connection", None)

        with pytest.raises(MissingConnectionError):
            add_task(session, example, song_id=7)

    assert find_task_states("example") == []


@pytest.mark.parametrize("value", ["someone@example.com", "7"])
def test_a_task_refuses_a_value_that_is_not_a_whole_number(
    value: str,
    find_task_states: Callable[[str], list[str]],
) -> None:
    @queue.task(name="example")
    def example(*, song_id: str) -> None:
        pass

    with Session(engine) as session, pytest.raises(ValidationError):
        add_task(session, example, song_id=value)

    assert find_task_states("example") == []


def test_a_task_refuses_a_value_without_a_name(
    find_task_states: Callable[[str], list[str]],
) -> None:
    @queue.task(name="example")
    def example(song_id: int) -> None:
        pass

    with Session(engine) as session, pytest.raises(PositionalValueError):
        add_task(session, example, 7)

    assert find_task_states("example") == []


def test_a_task_can_take_values_with_any_name(
    find_task_states: Callable[[str], list[str]],
) -> None:
    @queue.task(name="example")
    def example(*, session: int, task: int) -> None:
        pass

    with Session(engine) as database_session, database_session.begin():
        add_task(database_session, example, session=1, task=2)

    assert find_task_states("example") == ["todo"]


@pytest.mark.parametrize("seconds_since_the_last_sign", [None, 31])
def test_the_check_fails_without_a_live_worker(
    seconds_since_the_last_sign: int | None,
    add_worker: Callable[[int], None],
) -> None:
    if seconds_since_the_last_sign is not None:
        add_worker(seconds_since_the_last_sign)

    with pytest.raises(NoLiveWorkerError):
        check_workers()


def test_the_check_passes_between_two_signs_of_a_worker(
    add_worker: Callable[[int], None],
) -> None:
    add_worker(20)

    check_workers()
