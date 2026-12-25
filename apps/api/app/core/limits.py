from dataclasses import dataclass
from datetime import timedelta
from http import HTTPStatus

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from app.core.config import make_database_address
from app.core.database import engine
from app.core.errors import AppError
from app.core.models import Attempt
from app.core.security import hash_visitor

engine_of_attempts = sa.create_engine(make_database_address(), pool_pre_ping=True)


@dataclass(frozen=True)
class Limit:
    name: str
    attempts: int
    period: timedelta

    def describe(self) -> str:
        return f"{self.attempts} in {self.period // timedelta(minutes=1)} min"


class TooManyAttempts(AppError):
    status = HTTPStatus.TOO_MANY_REQUESTS
    code = "too_many_attempts"

    def __init__(self, seconds_to_wait: int) -> None:
        super().__init__(headers={"Retry-After": str(seconds_to_wait)})


def count_attempt(limit: Limit, visitor: str) -> None:
    period = sa.literal(limit.period)

    first_attempt = postgresql.insert(Attempt).values(
        limit_name=limit.name,
        visitor=hash_visitor(visitor),
        count=1,
        ends_at=sa.func.clock_timestamp() + period,
    )

    period_has_ended = Attempt.ends_at <= first_attempt.excluded.ends_at - period
    time_left = sa.extract("epoch", Attempt.ends_at - sa.func.clock_timestamp())
    seconds_to_wait = sa.cast(sa.func.greatest(sa.func.ceil(time_left), 1), sa.Integer)

    add_attempt = first_attempt.on_conflict_do_update(
        index_elements=[Attempt.limit_name, Attempt.visitor],
        set_={
            "count": sa.case((period_has_ended, 1), else_=Attempt.count + 1),
            "ends_at": sa.case(
                (period_has_ended, first_attempt.excluded.ends_at), else_=Attempt.ends_at
            ),
        },
    ).returning(Attempt.count, seconds_to_wait)

    with engine_of_attempts.begin() as connection:
        count, wait = connection.execute(add_attempt).one()

    if count > limit.attempts:
        raise TooManyAttempts(wait)


def delete_old_attempts() -> None:
    ended = Attempt.ends_at <= sa.func.clock_timestamp()

    with engine.begin() as connection:
        connection.execute(sa.delete(Attempt).where(ended))
