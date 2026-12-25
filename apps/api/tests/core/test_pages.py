from collections.abc import Iterator, Sequence
from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.core.api import Api
from app.core.database import Base, DatabaseSession, engine
from app.core.errors import WrongInput
from app.core.pages import Cursor, Page, read_cursor, read_page, write_cursor

START = datetime(2026, 5, 1, 12, tzinfo=UTC)


class ExampleBase(Base):
    __abstract__ = True

    metadata = sa.MetaData()


class Example(ExampleBase):
    __tablename__ = "example_rows"

    id: Mapped[int] = mapped_column(primary_key=True)
    made_at: Mapped[datetime]


api = Api()


def show_ids(rows: Sequence[Example]) -> list[int]:
    return [row.id for row in rows]


@api.get("/rows")
def list_rows(session: DatabaseSession, cursor: Cursor = None) -> Page[int]:
    order = (Example.made_at, Example.id)

    return read_page(session, sa.select(Example), order, cursor, show_ids)


client = TestClient(api)


@pytest.fixture(autouse=True)
def rows() -> Iterator[None]:
    ExampleBase.metadata.create_all(engine)

    yield

    ExampleBase.metadata.drop_all(engine)


def add_rows(first: int, last: int, made_at: datetime = START) -> None:
    with Session(engine) as session, session.begin():
        session.add_all(Example(id=number, made_at=made_at) for number in range(first, last + 1))


def ask(cursor: str | None = None) -> Page[int]:
    answer = client.get("/rows", params={"cursor": cursor} if cursor else {})

    return Page[int].model_validate_json(answer.content)


def test_a_list_without_rows_has_no_next_page() -> None:
    assert ask() == Page(items=[], next=None)


def test_fifty_rows_are_one_page() -> None:
    add_rows(1, 50)

    assert ask() == Page(items=list(range(50, 0, -1)), next=None)


def test_each_row_of_the_same_moment_comes_one_time() -> None:
    add_rows(1, 120)

    first = ask()
    second = ask(first.next)
    third = ask(second.next)

    assert [len(page.items) for page in (first, second, third)] == [50, 50, 20]
    assert first.items + second.items + third.items == list(range(120, 0, -1))
    assert third.next is None


def test_the_newest_time_comes_first_and_not_the_highest_number() -> None:
    add_rows(1, 1, START + timedelta(microseconds=1))
    add_rows(2, 2)

    assert ask().items == [1, 2]


def test_a_new_row_does_not_move_the_next_page() -> None:
    add_rows(1, 60)
    first = ask()
    add_rows(61, 70, START + timedelta(seconds=1))

    assert ask(first.next).items == list(range(10, 0, -1))


def test_a_cursor_shows_nothing_and_fits_in_the_address() -> None:
    highest = 2**63 - 1
    cursor = write_cursor(START, highest)

    assert len(cursor) <= 200
    assert str(highest) not in cursor
    assert read_cursor(cursor) == (START, highest)


@pytest.mark.parametrize("cursor", ["wrong", "ş", "", "a" * 201, "gAAAAAB="])
def test_a_wrong_cursor_is_wrong_input(cursor: str) -> None:
    response = client.get("/rows", params={"cursor": cursor})

    assert response.status_code == WrongInput.status
    assert response.json()["code"] == WrongInput.code


def test_a_changed_cursor_is_wrong_input() -> None:
    cursor = write_cursor(START, 1)
    changed = cursor[:30] + ("A" if cursor[30] != "A" else "B") + cursor[31:]

    with pytest.raises(WrongInput):
        read_cursor(changed)
