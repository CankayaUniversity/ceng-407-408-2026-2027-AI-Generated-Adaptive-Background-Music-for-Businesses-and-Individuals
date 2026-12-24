from collections.abc import Iterator
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from app.core import database

PROJECT_FILE = Path(__file__).parents[1] / "pyproject.toml"
EMPTY_DATABASE = "empty_for_migrations"


@pytest.fixture
def empty_database(monkeypatch: pytest.MonkeyPatch) -> Iterator[sa.Engine]:
    server = database.engine.execution_options(isolation_level="AUTOCOMMIT")
    drop = sa.text(f"DROP DATABASE IF EXISTS {EMPTY_DATABASE} WITH (FORCE)")

    with server.connect() as connection:
        connection.execute(drop)
        connection.execute(sa.text(f"CREATE DATABASE {EMPTY_DATABASE}"))

    empty = sa.create_engine(database.engine.url.set(database=EMPTY_DATABASE))
    monkeypatch.setattr(database, "engine", empty)

    yield empty

    empty.dispose()

    with server.connect() as connection:
        connection.execute(drop)


def test_an_empty_database_gets_all_migrations_that_the_models_need(
    empty_database: sa.Engine,
) -> None:
    settings = Config(toml_file=PROJECT_FILE)

    command.upgrade(settings, "heads")
    command.check(settings)

    assert sa.inspect(empty_database).has_table("procrastinate_jobs")


def test_our_migrations_are_one_line_beside_the_line_of_the_queue() -> None:
    scripts = ScriptDirectory.from_config(Config(toml_file=PROJECT_FILE))

    lines = [sorted(head.branch_labels) for head in scripts.get_revisions("heads")]

    assert sorted(lines) == [["app"], ["procrastinate"]]
