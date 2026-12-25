from collections.abc import Sequence
from datetime import timedelta
from http import HTTPStatus
from typing import Any

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.limits import Limit, count_attempt
from app.core.pages import Page, read_page
from app.core.schemas import find_named
from app.playlists.cards import find_visible_playlist
from app.reports import schemas
from app.reports.models import Report
from app.songs.cards import find_public_ids, find_visible_song
from app.users.models import User
from app.users.people import find_person
from app.users.service import find_makers

REPORTS = Limit(name="reports", attempts=10, period=timedelta(hours=1))


class AlreadyReported(AppError):
    status = HTTPStatus.CONFLICT
    code = "already_reported"


def find_target(session: Session, viewer: User, new_report: schemas.NewReport) -> dict[str, Any]:
    if new_report.song_id is not None:
        song = find_visible_song(session, viewer, new_report.song_id)

        return {"song_id": song.id, "song_title": song.title}

    if new_report.username is not None:
        return {"person_id": find_person(session, new_report.username).id}

    if new_report.playlist_id is not None:
        playlist = find_visible_playlist(session, viewer, new_report.playlist_id)

        return {"playlist_public_id": playlist.public_id, "playlist_title": playlist.title}

    return {}


def add_report(session: Session, reporter: User, new_report: schemas.NewReport) -> None:
    count_attempt(REPORTS, str(reporter.public_id))

    values = {
        "reporter_id": reporter.id,
        "kind": new_report.kind,
        "reason": new_report.reason,
        "words": new_report.words,
    }

    added = session.scalar(
        postgresql.insert(Report)
        .values(values | find_target(session, reporter, new_report))
        .on_conflict_do_nothing()
        .returning(Report.id)
    )

    if added is None:
        raise AlreadyReported

    session.commit()


def show_reports(session: Session, reports: Sequence[Report]) -> list[schemas.Report]:
    reporters = {report.reporter_id for report in reports}
    reported = {report.person_id for report in reports if report.person_id is not None}

    people = find_makers(session, reporters | reported)
    song_ids = find_public_ids(session, [report.song_id for report in reports])

    return [
        schemas.Report(
            id=report.public_id,
            kind=report.kind,
            reason=report.reason,
            words=report.words,
            created_at=report.created_at,
            reporter=people[report.reporter_id],
            song=find_named(song_ids.get(report.song_id), report.song_title),
            playlist=find_named(report.playlist_public_id, report.playlist_title),
            person=None if report.person_id is None else people[report.person_id],
            decision=report.decision,
            decided_at=report.decided_at,
        )
        for report in reports
    ]


def read_reports(session: Session, cursor: str | None, *, is_open: bool) -> Page[schemas.Report]:
    has_no_decision = Report.decided_at.is_(None)

    return read_page(
        session,
        sa.select(Report).where(has_no_decision if is_open else ~has_no_decision),
        (Report.created_at, Report.id),
        cursor,
        lambda reports: show_reports(session, reports),
    )
