from collections.abc import Iterator
from contextlib import contextmanager

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine

SONG_LOCKS = 1


@contextmanager
def lock_song(song_id: int) -> Iterator[bool]:
    with engine.connect() as connection:
        connection.execution_options(isolation_level="AUTOCOMMIT")
        connection.detach()

        is_locked = connection.scalar(
            sa.select(sa.func.pg_try_advisory_lock(SONG_LOCKS, song_id, type_=sa.Boolean))
        )

        try:
            yield bool(is_locked)
        finally:
            connection.execute(sa.select(sa.func.pg_advisory_unlock_all()))


def is_song_locked(session: Session, song_id: int) -> bool:
    find_lock = sa.text(
        "SELECT EXISTS (SELECT FROM pg_locks WHERE locktype = 'advisory' AND granted"
        " AND database = (SELECT oid FROM pg_database WHERE datname = current_database())"
        " AND classid = :kind AND objid = :song_id AND objsubid = 2)"
    )

    return bool(session.scalar(find_lock, {"kind": SONG_LOCKS, "song_id": song_id}))
