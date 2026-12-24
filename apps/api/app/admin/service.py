import sqlalchemy as sa
from pydantic import SecretStr
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.models import SHOWN_CHARACTERS, SavedKey
from app.core.errors import WrongInput
from app.core.security import decrypt, encrypt, encrypt_again

SHORTEST_KEY_THAT_SHOWS_ITS_END = 16


def save_key(session: Session, name: str, key: SecretStr) -> None:
    value = key.get_secret_value().strip()

    if not value:
        raise WrongInput

    shows_its_end = len(value) >= SHORTEST_KEY_THAT_SHOWS_ITS_END

    new = postgresql.insert(SavedKey).values(
        name=name,
        encrypted_key=encrypt(SecretStr(value)),
        last_four=value[-SHOWN_CHARACTERS:] if shows_its_end else "",
    )

    replaced_columns = (SavedKey.encrypted_key, SavedKey.last_four, SavedKey.changed_at)

    session.execute(
        new.on_conflict_do_update(
            index_elements=[SavedKey.name],
            set_={column.key: new.excluded[column.key] for column in replaced_columns},
        )
    )

    session.commit()


def read_key(session: Session, name: str) -> SecretStr | None:
    find_key = sa.select(SavedKey.encrypted_key).where(SavedKey.name == name)

    encrypted = session.scalar(find_key)

    return None if encrypted is None else decrypt(encrypted)


def encrypt_keys_again(session: Session) -> None:
    lock_current_rows = (
        sa.select(SavedKey).with_for_update().execution_options(populate_existing=True)
    )

    for saved in session.scalars(lock_current_rows):
        saved.encrypted_key = encrypt_again(saved.encrypted_key)

    session.commit()
