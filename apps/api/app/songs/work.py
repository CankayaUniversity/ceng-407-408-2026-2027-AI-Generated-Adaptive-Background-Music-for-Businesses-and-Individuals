from datetime import UTC, datetime
from decimal import Decimal

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.models import Song, Work, WorkError, WorkKind, WorkResult

MOST_TRIES = 3
IS_PAID_MUSIC = sa.and_(Work.kind == WorkKind.MUSIC, Work.cost > 0)
ERRORS_TO_TRY_AGAIN = (WorkError.BUSY, WorkError.UNREACHABLE, WorkError.INTERRUPTED)
ERRORS_WITHOUT_COST = {
    WorkError.BUSY,
    WorkError.UNREACHABLE,
    WorkError.REFUSED,
    WorkError.PROMPT_REFUSED,
}


def find_result(error: WorkError | None) -> WorkResult:
    match error:
        case None:
            return WorkResult.SUCCEEDED
        case WorkError.RESULT_UNKNOWN | WorkError.INTERRUPTED:
            return WorkResult.UNKNOWN
        case _:
            return WorkResult.FAILED


def end_work(work: Work, error: WorkError | None) -> None:
    work.ended_at = datetime.now(UTC)
    work.result = find_result(error)
    work.error = error

    if work.kind is WorkKind.MUSIC and error in ERRORS_WITHOUT_COST:
        work.cost = Decimal(0)


def end_interrupted_work(session: Session, owner: sa.ColumnElement[bool]) -> set[WorkKind]:
    open_work = sa.select(Work).where(owner, Work.ended_at.is_(None))
    kinds = set[WorkKind]()

    for work in session.scalars(open_work):
        end_work(work, WorkError.INTERRUPTED)
        kinds.add(work.kind)

    return kinds


def count_errors(session: Session, song: Song, *errors: WorkError) -> int:
    count = sa.select(sa.func.count()).where(Work.song_id == song.id, Work.error.in_(errors))

    return session.scalars(count).one()


def has_no_tries_left(session: Session, song: Song) -> bool:
    return count_errors(session, song, *ERRORS_TO_TRY_AGAIN) >= MOST_TRIES


def has_paid_work(session: Session, song: Song) -> bool:
    paid = sa.select(Work.id).where(Work.song_id == song.id, IS_PAID_MUSIC)

    return session.scalar(sa.select(paid.exists())) is True
