from collections.abc import Callable
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
import sqlalchemy as sa
from procrastinate.exceptions import AlreadyEnqueued
from procrastinate.periodic import PeriodicDeferrer
from procrastinate.tasks import Task
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.queue import Queue, add_task, queue
from app.core.tasks import clean_up, run_lost_tasks_again

pytestmark = pytest.mark.usefixtures("empty_queue")

TURKEY = ZoneInfo("Europe/Istanbul")


def make_days_pass(days: int) -> None:
    query = sa.text("UPDATE procrastinate_events SET at = at - make_interval(days => :days)")

    with engine.begin() as connection:
        connection.execute(query, {"days": days})


def leave_task_without_a_worker(earlier_attempts: int) -> None:
    query = sa.text("UPDATE procrastinate_jobs SET status = 'doing', attempts = :attempts")

    with engine.begin() as connection:
        connection.execute(query, {"attempts": earlier_attempts})


def give_task_to_the_worker() -> None:
    query = sa.text(
        "UPDATE procrastinate_jobs SET status = 'doing', worker_id = procrastinate_workers.id"
        " FROM procrastinate_workers"
    )

    with engine.begin() as connection:
        connection.execute(query)


def find_due_times(at: datetime) -> dict[str, datetime]:
    deferrer = PeriodicDeferrer(registry=queue.periodic_registry, **queue.periodic_defaults)

    return {
        periodic.task.name: datetime.fromtimestamp(timestamp, TURKEY)
        for periodic, timestamp in deferrer.get_previous_tasks(at=at.timestamp())
    }


@pytest.mark.parametrize(("days", "states"), [(6, ["succeeded"]), (8, [])])
def test_a_finished_task_is_removed_after_a_week(
    days: int,
    states: list[str],
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
    start_periodic_task: Callable[[str], None],
) -> None:
    @queue.task(name="example")
    def example() -> None:
        pass

    with Session(engine) as session, session.begin():
        add_task(session, example)

    run_waiting_tasks()
    make_days_pass(days)

    start_periodic_task(clean_up.name)

    run_waiting_tasks()

    assert find_task_states("example") == states


@pytest.mark.parametrize("end", ["failed", "cancelled", "aborted"])
def test_a_task_without_success_is_removed_too(
    end: str,
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
    start_periodic_task: Callable[[str], None],
) -> None:
    @queue.task(name="example")
    def example() -> None:
        pass

    with Session(engine) as session, session.begin():
        add_task(session, example)

    with engine.begin() as connection:
        connection.execute(sa.text("UPDATE procrastinate_jobs SET status = 'doing'"))
        connection.execute(
            sa.text("UPDATE procrastinate_jobs SET status = :end"),
            {"end": end},
        )

    make_days_pass(8)

    start_periodic_task(clean_up.name)

    run_waiting_tasks()

    assert find_task_states("example") == []


@pytest.mark.parametrize(
    ("earlier_attempts", "state"),
    [(0, "succeeded"), (1, "succeeded"), (2, "failed")],
)
def test_a_lost_task_runs_again_until_it_had_three_attempts(
    earlier_attempts: int,
    state: str,
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
    start_periodic_task: Callable[[str], None],
) -> None:
    @queue.task(name="example")
    def example() -> None:
        pass

    with Session(engine) as session, session.begin():
        add_task(session, example)

    leave_task_without_a_worker(earlier_attempts)

    start_periodic_task(run_lost_tasks_again.name)

    run_waiting_tasks()

    assert find_task_states("example") == [state]


def test_the_task_of_a_live_worker_is_left_alone(
    add_worker: Callable[[int], None],
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
    start_periodic_task: Callable[[str], None],
) -> None:
    @queue.task(name="example")
    def example() -> None:
        pass

    with Session(engine) as session, session.begin():
        add_task(session, example)

    add_worker(20)
    give_task_to_the_worker()

    start_periodic_task(run_lost_tasks_again.name)

    run_waiting_tasks()

    assert find_task_states("example") == ["doing"]


def test_a_night_that_was_slept_through_is_done_at_the_next_start() -> None:
    due = find_due_times(datetime(2026, 5, 1, 12, tzinfo=TURKEY))

    assert due[clean_up.name] == datetime(2026, 5, 1, 5, tzinfo=TURKEY)


def test_lost_tasks_are_looked_for_every_five_minutes() -> None:
    due = find_due_times(datetime(2026, 5, 1, 12, 9, tzinfo=TURKEY))

    assert due[run_lost_tasks_again.name] == datetime(2026, 5, 1, 12, 5, tzinfo=TURKEY)


@pytest.mark.parametrize("task", [clean_up, run_lost_tasks_again], ids=lambda task: task.name)
def test_a_care_task_waits_only_one_time(
    task: Task[..., object, ...],
    start_periodic_task: Callable[[str], None],
) -> None:
    start_periodic_task(task.name)

    with pytest.raises(AlreadyEnqueued):
        start_periodic_task(task.name)

    assert task.queue == Queue.CARE
