from collections.abc import Callable
from datetime import timedelta

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.limits import Limit, count_attempt
from app.core.models import Attempt
from app.core.queue import add_task, queue
from app.core.tasks import clean_up, run_lost_tasks_again

pytestmark = pytest.mark.usefixtures("empty_queue")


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


@pytest.mark.usefixtures("empty_attempts")
def test_the_attempts_of_an_ended_period_are_removed_at_night(
    run_waiting_tasks: Callable[[], None],
    start_periodic_task: Callable[[str], None],
) -> None:
    count_attempt(Limit(name="example", attempts=1, period=timedelta(0)), "203.0.113.7")

    start_periodic_task(clean_up.name)

    run_waiting_tasks()

    with engine.connect() as connection:
        assert connection.execute(sa.select(Attempt.limit_name)).all() == []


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
