from http import HTTPStatus

from fastapi import APIRouter
from pydantic import AwareDatetime

from app.auth.access import SignedIn
from app.core.database import DatabaseSession
from app.core.pages import Cursor, Page
from app.notifications.inbox import (
    count_unread,
    delete_notifications,
    mark_as_read,
    read_notifications,
)
from app.notifications.schemas import Notification, NotificationCount

router = APIRouter(prefix="/api/notifications")


@router.get("")
def list_notifications(
    user: SignedIn, session: DatabaseSession, cursor: Cursor = None
) -> Page[Notification]:
    return read_notifications(session, user, cursor)


@router.delete("", status_code=HTTPStatus.NO_CONTENT)
def clear_notifications(user: SignedIn, session: DatabaseSession, until: AwareDatetime) -> None:
    delete_notifications(session, user, until)


@router.get("/count")
def count_unread_notifications(user: SignedIn, session: DatabaseSession) -> NotificationCount:
    return count_unread(session, user)


@router.post("/read", status_code=HTTPStatus.NO_CONTENT)
def mark_notifications_as_read(user: SignedIn, session: DatabaseSession) -> None:
    mark_as_read(session, user)
