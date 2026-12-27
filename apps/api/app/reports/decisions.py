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


class NothingToShow(AppError):
    status = HTTPStatus.CONFLICT
    code = "nothing_to_show"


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


def lock_content(session: Session, report: Report) -> Song | Playlist | None:
    find_content: sa.Select[Song] | sa.Select[Playlist]

    match report.kind:
        case ReportKind.SONG:
            find_content = sa.select(Song).where(Song.id == report.song_id)
        case ReportKind.PLAYLIST:
            find_content = sa.select(Playlist).where(
                Playlist.public_id == report.playlist_public_id
            )
        case ReportKind.PERSON | ReportKind.QUESTION:
            return None

    return session.scalar(find_content.with_for_update().execution_options(populate_existing=True))


def lock_reports(
    session: Session, has_target: sa.ColumnElement[bool], decision: ReportDecision | None
) -> Sequence[Report]:
    return session.scalars(
        sa.select(Report)
        .where(has_target, Report.decision.is_not_distinct_from(decision))
        .order_by(Report.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).all()


def lock_same_reports(
    session: Session, report: Report, decision: ReportDecision | None
) -> Sequence[Report]:
    reports = lock_reports(session, has_same_target(report), decision)

    if report not in reports:
        raise AlreadyDecided

    return reports


def find_links(report: Report) -> NotificationLinks:
    if report.song_id is not None:
        return {"song_id": report.song_id, "song_title": report.song_title}

    if report.playlist_public_id is not None and report.playlist_title is not None:
        return {
            "playlist_public_id": report.playlist_public_id,
            "playlist_title": report.playlist_title,
        }

    return {}


def find_answer(report: Report, decision: ReportDecision) -> NotificationKind:
    if report.kind is ReportKind.QUESTION:
        return NotificationKind.QUESTION_READ

    match decision:
        case ReportDecision.HIDE:
            return NotificationKind.REPORT_ACCEPTED
        case ReportDecision.KEEP | ReportDecision.SHOW:
            return NotificationKind.REPORT_REFUSED


def close_report(session: Session, report: Report, decision: ReportDecision) -> None:
    report.decision = decision
    report.decided_at = datetime.now(UTC)

    notify(session, report.reporter_id, find_answer(report, decision), **find_links(report))


def keep(session: Session, moderator: User, report: Report) -> None:
    lock_content(session, report)
    lock_same_reports(session, report, None)

    close_report(session, report, ReportDecision.KEEP)

    record_action(session, moderator, AuditAction.DECIDE_REPORT, report.public_id)


def is_deleted(content: Song | Playlist) -> bool:
    return isinstance(content, Playlist) and content.deleted_at is not None


def hide(session: Session, moderator: User, report: Report) -> None:
    content = lock_content(session, report)
    reports = lock_same_reports(session, report, None)
    content_id = report.playlist_public_id if content is None else content.public_id

    if content_id is None:
        raise NothingToHide

    if content is not None and content.hidden_at is None:
        content.hidden_at = datetime.now(UTC)

        if not is_deleted(content):
            notify(session, content.user_id, NotificationKind.CONTENT_HIDDEN, **find_links(report))

    for same in reports:
        close_report(session, same, ReportDecision.HIDE)

    record_action(session, moderator, AuditAction.HIDE_CONTENT, content_id)


def show_again(session: Session, moderator: User, report: Report) -> None:
    content = lock_content(session, report)

    if content is None or content.hidden_at is None or is_deleted(content):
        raise NothingToShow

    reports = lock_same_reports(session, report, ReportDecision.HIDE)

    content.hidden_at = None
    notify(session, content.user_id, NotificationKind.CONTENT_SHOWN, **find_links(report))

    for same in reports:
        close_report(session, same, ReportDecision.SHOW)

    record_action(session, moderator, AuditAction.SHOW_CONTENT, content.public_id)


def decide(session: Session, moderator: User, public_id: UUID, decision: ReportDecision) -> None:
    report = session.scalar(sa.select(Report).where(Report.public_id == public_id))

    if report is None:
        raise NotFound

    if report.kind is ReportKind.PERSON and moderator.role is not Role.ADMIN:
        raise NotAllowed

    match decision:
        case ReportDecision.KEEP:
            keep(session, moderator, report)
        case ReportDecision.HIDE:
            hide(session, moderator, report)
        case ReportDecision.SHOW:
            show_again(session, moderator, report)

    session.commit()


def close_reports_about_person(session: Session, person: User) -> None:
    for report in lock_reports(session, Report.person_id == person.id, None):
        close_report(session, report, ReportDecision.HIDE)
