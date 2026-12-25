from collections.abc import Iterator
from datetime import datetime
from enum import Enum

import sqlalchemy as sa
from fastapi.responses import StreamingResponse
from fastapi.testclient import TestClient
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import CreateTable

from app.core.api import Api
from app.core.database import Base, DatabaseSession, engine


class State(Enum):
    WAITING = "waiting"
    READY = "ready"


class ExampleBase(Base):
    __abstract__ = True

    metadata = sa.MetaData(naming_convention=Base.metadata.naming_convention)


class Example(ExampleBase):
    __tablename__ = "examples"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(unique=True)
    parent_id: Mapped[int] = mapped_column(sa.ForeignKey("examples.id"))
    state: Mapped[State]
    made_at: Mapped[datetime]


table = str(CreateTable(ExampleBase.metadata.tables["examples"]).compile(engine))


def test_a_time_keeps_its_time_zone() -> None:
    assert "made_at TIMESTAMP WITH TIME ZONE NOT NULL" in table


def test_a_new_choice_needs_no_new_database_type() -> None:
    assert "state VARCHAR(7) NOT NULL" in table


def test_each_rule_has_a_name_so_that_a_migration_can_remove_it() -> None:
    assert "CONSTRAINT pk_examples PRIMARY KEY (id)" in table
    assert "CONSTRAINT uq_examples_title UNIQUE (title)" in table
    assert "CONSTRAINT fk_examples_parent_id_examples FOREIGN KEY(parent_id)" in table


def test_a_connection_that_the_database_closed_is_replaced() -> None:
    engine.dispose()

    with engine.connect() as other:
        with engine.connect() as connection:
            closed = connection.scalar(sa.text("SELECT pg_backend_pid()"))

        other.execute(sa.text("SELECT pg_terminate_backend(:closed)"), {"closed": closed})

        with engine.connect() as connection:
            assert connection.scalar(sa.text("SELECT pg_backend_pid()")) != closed


def count_used_connections() -> int:
    assert isinstance(engine.pool, sa.QueuePool)

    return engine.pool.checkedout()


def test_a_file_that_is_sent_holds_no_connection() -> None:
    api = Api()
    before = count_used_connections()

    def send_parts() -> Iterator[str]:
        yield str(count_used_connections() - before)

    @api.get("/file")
    def read_file(session: DatabaseSession) -> StreamingResponse:
        session.execute(sa.text("SELECT 1"))

        assert count_used_connections() == before + 1

        return StreamingResponse(send_parts())

    assert TestClient(api).get("/file").text == "0"
