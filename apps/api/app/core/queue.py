import json
from enum import StrEnum

import procrastinate
import sqlalchemy as sa
from procrastinate.tasks import Task
from pydantic import ConfigDict, TypeAdapter
from sqlalchemy.orm import Session

from app.core.config import make_database_address
from app.core.database import engine

MOST_SONGS_AT_ONCE = 3
OTHER_TASKS_AT_THE_SAME_TIME = 4
SECONDS_WITHOUT_A_SIGN_OF_LIFE = 30
SECONDS_TO_CATCH_UP_A_PERIODIC_TASK = 24 * 60 * 60
NIGHTLY_CRON = "0 5 * * *"
CARE_CRON = "*/5 * * * *"
TASK_VALUES = TypeAdapter(dict[str, int], config=ConfigDict(strict=True))


class Queue(StrEnum):
    TEXT = "text"
    MUSIC = "music"
    MAIL = "mail"
    CARE = "care"


class MissingConnectionError(RuntimeError):
    pass


class PositionalValueError(TypeError):
    pass


class NoLiveWorkerError(RuntimeError):
    pass


queue = procrastinate.App(
    connector=procrastinate.PsycopgConnector(
        kwargs=make_database_address().translate_connect_args(username="user", database="dbname")
    ),
    periodic_defaults={"max_delay": SECONDS_TO_CATCH_UP_A_PERIODIC_TASK},
)


def add_task[**Parameters, Result, **Values](
    session: Session,
    task: Task[Parameters, Result, Values],
    /,
    *positional: Values.args,
    **values: Values.kwargs,
) -> None:
    if positional:
        raise PositionalValueError

    connection = session.connection().connection.driver_connection

    if connection is None:
        raise MissingConnectionError

    numbers = TASK_VALUES.validate_python(values)

    task.configure(connection=connection).defer(**numbers)


def has_open_task(session: Session, task_name: str, **values: int) -> bool:
    find_open_task = sa.text(
        "SELECT EXISTS (SELECT FROM procrastinate_jobs WHERE task_name = :task_name"
        " AND args = CAST(:values AS jsonb) AND status IN ('todo', 'doing'))"
    )

    parameters = {"task_name": task_name, "values": json.dumps(values)}

    return bool(session.scalar(find_open_task, parameters))


def check_workers() -> None:
    find_live_worker = sa.text(
        "SELECT EXISTS (SELECT FROM procrastinate_workers"
        " WHERE last_heartbeat > now() - make_interval(secs => :seconds))"
    )

    with engine.connect() as connection:
        found = connection.scalar(find_live_worker, {"seconds": SECONDS_WITHOUT_A_SIGN_OF_LIFE})

    if not found:
        raise NoLiveWorkerError
