from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin import schemas
from app.admin.models import AuditEntry
from app.core.pages import Page, read_page
from app.songs.cards import find_named_songs
from app.songs.models import Work


def find_seconds(work: Work) -> float | None:
    if work.ended_at is None:
        return None

    return (work.ended_at - work.started_at).total_seconds()


def show_work(session: Session, entries: Sequence[Work]) -> list[schemas.WorkEntry]:
    songs = find_named_songs(session, [entry.song_id for entry in entries])

    return [
        schemas.WorkEntry(
            id=entry.id,
            kind=entry.kind,
            service=entry.service,
            model=entry.model,
            started_at=entry.started_at,
            seconds=find_seconds(entry),
            cost=entry.cost,
            result=entry.result,
            error=entry.error,
            song=None if entry.song_id is None else songs[entry.song_id],
        )
        for entry in entries
    ]


def read_work(session: Session, cursor: str | None) -> Page[schemas.WorkEntry]:
    return read_page(
        session,
        sa.select(Work),
        (Work.started_at, Work.id),
        cursor,
        lambda entries: show_work(session, entries),
    )


def show_audit_entries(entries: Sequence[AuditEntry]) -> list[schemas.AuditEntry]:
    return [schemas.AuditEntry.model_validate(entry, from_attributes=True) for entry in entries]


def read_audit_entries(session: Session, cursor: str | None) -> Page[schemas.AuditEntry]:
    return read_page(
        session,
        sa.select(AuditEntry),
        (AuditEntry.made_at, AuditEntry.id),
        cursor,
        show_audit_entries,
    )
