from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from datetime import timedelta

import pytest
import sqlalchemy as sa

from app.core.database import engine
from app.core.limits import Limit, TooManyAttempts, count_attempt, delete_old_attempts
from app.core.models import Attempt

TWO_ATTEMPTS = Limit(name="example", attempts=2, period=timedelta(minutes=10))
VISITOR = "203.0.113.7"
MOST_CONNECTIONS = 15

pytestmark = pytest.mark.usefixtures("empty_database")


def is_allowed(limit: Limit = TWO_ATTEMPTS, visitor: str = VISITOR) -> bool:
    try:
        count_attempt(limit, visitor)
    except TooManyAttempts:
        return False

    return True


def let_time_pass(time: timedelta) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(Attempt).values(ends_at=Attempt.ends_at - time))


def read_end_of_period() -> object:
    with engine.connect() as connection:
        return connection.scalar(sa.select(Attempt.ends_at))


def test_the_attempt_after_the_last_allowed_one_is_refused() -> None:
    assert [is_allowed() for _ in range(3)] == [True, True, False]


def test_a_refused_visitor_learns_when_to_come_back() -> None:
    is_allowed()
    is_allowed()
    let_time_pass(timedelta(minutes=4))

    with pytest.raises(TooManyAttempts) as refusal:
        count_attempt(TWO_ATTEMPTS, VISITOR)

    assert refusal.value.headers is not None
    assert 355 <= int(refusal.value.headers["Retry-After"]) <= 360


def test_a_visitor_who_waits_as_told_is_allowed_again() -> None:
    is_allowed()
    is_allowed()

    with pytest.raises(TooManyAttempts) as refusal:
        count_attempt(TWO_ATTEMPTS, VISITOR)

    assert refusal.value.headers is not None
    let_time_pass(timedelta(seconds=int(refusal.value.headers["Retry-After"])))

    assert is_allowed()


def test_the_wait_is_never_shorter_than_one_second() -> None:
    nothing_allowed = Limit(name="example", attempts=0, period=timedelta(microseconds=1))

    with pytest.raises(TooManyAttempts) as refusal:
        count_attempt(nothing_allowed, VISITOR)

    assert refusal.value.headers == {"Retry-After": "1"}


def test_each_visitor_and_each_limit_count_alone() -> None:
    other_limit = Limit(name="other", attempts=2, period=timedelta(minutes=10))
    is_allowed()
    is_allowed()

    assert is_allowed(visitor="203.0.113.8")
    assert is_allowed(limit=other_limit)
    assert not is_allowed()


def test_a_new_period_starts_after_the_old_one_ended() -> None:
    is_allowed()
    is_allowed()
    let_time_pass(timedelta(minutes=11))

    assert [is_allowed() for _ in range(3)] == [True, True, False]


def test_a_refused_attempt_does_not_make_the_period_longer() -> None:
    is_allowed()
    is_allowed()
    end = read_end_of_period()

    is_allowed()

    assert read_end_of_period() == end


def test_attempts_at_the_same_time_do_not_pass_the_limit() -> None:
    ten_attempts = Limit(name="example", attempts=10, period=timedelta(minutes=10))

    with ThreadPoolExecutor(max_workers=15) as threads:
        allowed = list(threads.map(lambda _: is_allowed(ten_attempts), range(40)))

    assert allowed.count(True) == 10


def test_an_attempt_needs_no_connection_of_the_requests() -> None:
    pool = engine.pool

    assert isinstance(pool, sa.QueuePool)

    with ExitStack() as open_connections:
        for _ in range(MOST_CONNECTIONS):
            open_connections.enter_context(engine.connect())

        assert pool.checkedout() == MOST_CONNECTIONS
        assert is_allowed()


def test_the_database_does_not_hold_the_address() -> None:
    is_allowed()

    with engine.connect() as connection:
        row = connection.execute(sa.text("SELECT * FROM attempts")).one()

    assert VISITOR not in str(row)
    assert VISITOR.encode() not in row.visitor
    assert len(row.visitor) == 32


def test_only_attempts_of_an_ended_period_are_deleted() -> None:
    is_allowed()
    let_time_pass(timedelta(minutes=11))
    is_allowed(visitor="203.0.113.8")

    delete_old_attempts()

    with engine.connect() as connection:
        assert connection.scalar(sa.select(sa.func.count()).select_from(Attempt)) == 1
