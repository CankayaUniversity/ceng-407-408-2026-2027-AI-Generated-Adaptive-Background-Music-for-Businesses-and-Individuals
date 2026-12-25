from collections.abc import Iterator
from concurrent.futures import Future, ThreadPoolExecutor, wait

import pytest
import sqlalchemy as sa
from cryptography.fernet import InvalidToken
from pydantic import BaseModel, SecretStr
from sqlalchemy.orm import Session

from app.admin import service
from app.admin.models import SavedKey
from app.core.database import engine
from app.core.errors import WrongInput
from app.core.security import encrypt_again

LONG_KEY = "example-key-1234"

pytestmark = pytest.mark.usefixtures("empty_database")


def save(value: str) -> None:
    with Session(engine) as session:
        service.write_key(session, "music", SecretStr(value))
        session.commit()


def read(name: str = "music") -> str | None:
    with Session(engine) as session:
        key = service.read_key(session, name)

    return None if key is None else key.get_secret_value()


def find_rows() -> list[SavedKey]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(SavedKey)))


def test_a_saved_key_can_be_read_again() -> None:
    save(LONG_KEY)

    assert read() == LONG_KEY
    assert read("mail") is None


def test_no_column_of_the_database_holds_the_key() -> None:
    save(LONG_KEY)

    with engine.connect() as connection:
        row = connection.execute(sa.text("SELECT * FROM saved_keys")).one()

    assert LONG_KEY not in str(row)
    assert LONG_KEY.encode() not in row.encrypted_key


def test_a_read_key_shows_only_stars_in_an_answer() -> None:
    class Answer(BaseModel):
        key: SecretStr

    save(LONG_KEY)

    with Session(engine) as session:
        key = service.read_key(session, "music")

    answer = Answer.model_validate({"key": key})

    assert str(key) == "**********"
    assert answer.model_dump_json() == '{"key":"**********"}'


@pytest.mark.parametrize(
    ("value", "shown"),
    [("example-key-1234", "1234"), ("short-password1", "")],
    ids=["16 characters", "15 characters"],
)
def test_only_a_long_key_shows_its_last_four_characters(value: str, shown: str) -> None:
    save(value)

    assert [row.last_four for row in find_rows()] == [shown]


def test_spaces_and_line_ends_around_a_key_are_removed() -> None:
    save(f"  {LONG_KEY}\r\n")

    assert read() == LONG_KEY


@pytest.mark.parametrize("value", ["", " \n "])
def test_a_blank_key_is_wrong_input(value: str) -> None:
    with pytest.raises(WrongInput):
        save(value)

    assert find_rows() == []


def test_a_second_saving_replaces_the_key() -> None:
    save(LONG_KEY)
    [first] = find_rows()

    save("another-key-5678")

    [second] = find_rows()
    assert read() == "another-key-5678"
    assert second.last_four == "5678"
    assert second.changed_at > first.changed_at


def test_a_changed_value_in_the_database_gives_an_error() -> None:
    save(LONG_KEY)

    with engine.begin() as connection:
        change = sa.text(
            "UPDATE saved_keys SET encrypted_key = overlay(encrypted_key PLACING :new FROM 40)"
        )
        connection.execute(change, {"new": b"xxxx"})

    with pytest.raises(InvalidToken):
        read()


def test_encrypting_again_keeps_the_key_and_its_time() -> None:
    save(LONG_KEY)
    [before] = find_rows()

    with Session(engine) as session:
        service.encrypt_keys_again(session)

    [after] = find_rows()
    assert after.encrypted_key != before.encrypted_key
    assert after.changed_at == before.changed_at
    assert read() == LONG_KEY


def test_encrypting_again_does_not_bring_back_a_key_that_was_loaded_before() -> None:
    save(LONG_KEY)

    with Session(engine) as session:
        loaded_before = session.scalars(sa.select(SavedKey)).all()
        save("another-key-5678")

        service.encrypt_keys_again(session)

    assert len(loaded_before) == 1
    assert read() == "another-key-5678"


@pytest.fixture
def other_admin() -> Iterator[ThreadPoolExecutor]:
    with ThreadPoolExecutor(max_workers=1) as thread:
        yield thread


def test_a_key_saved_during_the_encryption_is_not_lost(
    monkeypatch: pytest.MonkeyPatch,
    other_admin: ThreadPoolExecutor,
) -> None:
    savings: list[Future[None]] = []

    def save_in_between(encrypted: bytes) -> bytes:
        savings.append(other_admin.submit(save, "another-key-5678"))
        wait(savings, timeout=1)

        return encrypt_again(encrypted)

    monkeypatch.setattr(service, "encrypt_again", save_in_between)
    save(LONG_KEY)

    with Session(engine) as session:
        service.encrypt_keys_again(session)

    savings[0].result()
    assert read() == "another-key-5678"
