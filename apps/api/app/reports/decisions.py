from collections.abc import Sequence
from datetime import UTC, datetime
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction
from app.auth.access import NotAllowed
from app.core.errors import AppError, NotFound
from app.notifications.schemas import NotificationKind
from app.notifications.service import NotificationLinks, notify
from app.playlists.models import Playlist
from app.reports.models import Report
from app.reports.schemas import ReportDecision, ReportKind
from app.songs.models import Song
from app.users.models import User
from app.users.schemas import Role


class AlreadyDecided(AppError):
    status = HTTPStatus.CONFLICT
    code = "already_decided"


class NothingToHide(AppError):
    status = HTTPStatus.CONFLICT
    code = "nothing_to_hide"


def has_same_target(report: Report) -> sa.ColumnElement[bool]:
    match report.kind:
        case ReportKind.SONG:
            return Report.song_id == report.song_id
        case ReportKind.PLAYLIST:
            return Report.playlist_public_id == report.playlist_public_id
        case ReportKind.PERSON:
            return Report.person_id == report.person_id
        case ReportKind.QUESTION:
            return Report.id == report.id


def lock_target(session: Session, report: Report) -> None:
    if report.song_id is not None:
        session.execute(sa.select(Song.id).where(Song.id == report.song_id).with_for_update())

    if report.playlist_public_id is not None:
        session.execute(
            sa.select(Playlist.id)
            .where(Playlist.public_id == report.playlist_public_id)
            .with_for_update()
        )


def lock_open_reports(session: Session, is_wanted: sa.ColumnElement[bool]) -> Sequence[Report]:
    return session.scalars(
        sa.select(Report)
        .where(is_wanted, Report.decided_at.is_(None))
        .order_by(Report.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).all()


def find_links(report: Report) -> NotificationLinks:
    if report.song_id is not None:
        return {"song_id": report.song_id, "song_title": report.song_title}

    if report.playlist_public_id is not None and report.playlist_title is not None:
        return {
            "playlist_public_id": report.playlist_public_id,
            "playlist_title": report.playlist_title,
        }

    return {}


def close_report(session: Session, report: Report, decision: ReportDecision) -> None:
    report.decision = decision
    report.decided_at = datetime.now(UTC)

    notify(session, report.reporter_id, NotificationKind.REPORT_DECIDED, **find_links(report))


def hide_song(session: Session, song_id: int) -> int | None:
    return session.scalar(
        sa.update(Song)
        .where(Song.id == song_id, Song.hidden_at.is_(None))
        .values(hidden_at=sa.func.now())
        .returning(Song.user_id)
    )


def hide_playlist(session: Session, public_id: UUID) -> int | None:
    return session.scalar(
        sa.update(Playlist)
        .where(Playlist.public_id == public_id, Playlist.hidden_at.is_(None))
        .values(hidden_at=sa.func.now())
        .returning(Playlist.user_id)
    )


def hide_target(session: Session, report: Report) -> int | None:
    if report.song_id is not None:
        return hide_song(session, report.song_id)

    if report.playlist_public_id is not None:
        return hide_playlist(session, report.playlist_public_id)

    raise NothingToHide


def hide_and_close(session: Session, report: Report, reports: Sequence[Report]) -> None:
    owner_id = hide_target(session, report)

    if owner_id is not None:
        notify(session, owner_id, NotificationKind.REPORT_DECIDED, **find_links(report))

    for same in reports:
        close_report(session, same, ReportDecision.HIDE)


def decide(session: Session, moderator: User, public_id: UUID, decision: ReportDecision) -> None:
    report = session.scalar(sa.select(Report).where(Report.public_id == public_id))

    if report is None:
        raise NotFound

    if report.kind is ReportKind.PERSON and moderator.role is not Role.ADMIN:
        raise NotAllowed

    lock_target(session, report)

    reports = lock_open_reports(session, has_same_target(report))

    if report not in reports:
        raise AlreadyDecided

    match decision:
        case ReportDecision.KEEP:
            close_report(session, report, decision)
        case ReportDecision.HIDE:
            hide_and_close(session, report, reports)

    record_action(session, moderator, AuditAction.DECIDE_REPORT, public_id)

    session.commit()


def close_reports_about_person(session: Session, person: User) -> None:
    for report in lock_open_reports(session, Report.person_id == person.id):
        close_report(session, report, ReportDecision.HIDE)
