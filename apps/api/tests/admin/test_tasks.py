from collections.abc import Callable

import pytest
from cryptography.fernet import Fernet
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.admin.service import read_key, write_key
from app.admin.tasks import encrypt_saved_keys_again
from app.core.database import engine

KEYS = {"music": SecretStr("example-key-1234"), "mail": SecretStr("another-key-5678")}


@pytest.mark.usefixtures("empty_queue")
def test_after_the_night_the_old_encryption_key_is_not_needed(
    start_with_keys: Callable[..., None],
    start_periodic_task: Callable[[str], None],
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
) -> None:
    old_line = Fernet.generate_key().decode()
    new_line = Fernet.generate_key().decode()

    start_with_keys(old_line)

    with Session(engine) as session:
        for name, key in KEYS.items():
            write_key(session, name, key)

        session.commit()

    start_with_keys(new_line, old_line)
    start_periodic_task(encrypt_saved_keys_again.name)
    run_waiting_tasks()

    start_with_keys(new_line)

    assert find_task_states(encrypt_saved_keys_again.name) == ["succeeded"]

    with Session(engine) as session:
        assert {name: read_key(session, name) for name in KEYS} == KEYS
