from collections.abc import Collection
from datetime import UTC, datetime, timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.clients import tasks
from app.clients.models import UnusedFile
from app.clients.storage import delete_file
from app.core.database import engine
from app.core.queue import add_task

LONGEST_TIME_TO_SAVE_A_FILE = timedelta(hours=1)


def delete_files_later(session: Session, names: Collection[str]) -> None:
    if not names:
        return

    session.add_all(UnusedFile(name=name) for name in names)
    session.flush()

    add_task(session, tasks.delete_unused_files)


def delete_files_without_a_row() -> None:
    nobody_saves_it_now = datetime.now(UTC) - LONGEST_TIME_TO_SAVE_A_FILE

    with Session(engine) as session:
        files = session.scalars(sa.select(UnusedFile)).all()

    for file in files:
        delete_file(file.name)

    old_names = [file.name for file in files if file.created_at < nobody_saves_it_now]

    with Session(engine) as session, session.begin():
        session.execute(sa.delete(UnusedFile).where(UnusedFile.name.in_(old_names)))
