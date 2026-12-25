from http import HTTPStatus
from uuid import UUID

from fastapi import APIRouter, Depends

from app.auth.access import Moderator, SignedIn, moderator
from app.core.database import DatabaseSession
from app.core.pages import Cursor, Page
from app.reports.decisions import decide
from app.reports.schemas import NewDecision, NewReport, Report
from app.reports.service import add_report, read_reports

router = APIRouter(prefix="/api/reports")


@router.post("", status_code=HTTPStatus.NO_CONTENT)
def send_report(user: SignedIn, body: NewReport, session: DatabaseSession) -> None:
    add_report(session, user, body)


@router.get("", dependencies=[Depends(moderator)])
def list_reports(
    session: DatabaseSession, *, is_open: bool = True, cursor: Cursor = None
) -> Page[Report]:
    return read_reports(session, cursor, is_open=is_open)


@router.post("/{report_id}/decision", status_code=HTTPStatus.NO_CONTENT)
def decide_report(
    user: Moderator, report_id: UUID, body: NewDecision, session: DatabaseSession
) -> None:
    decide(session, user, report_id, body.decision)
