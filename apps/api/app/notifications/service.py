from datetime import timedelta
from typing import TypedDict, Unpack
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.notifications.models import Notification
from app.notifications.schemas import NotificationKind

TIME_WITHOUT_THE_SAME_NEWS = timedelta(days=1)


class NotificationLinks(TypedDict, total=False):
    person_id: int
    song_id: int
    song_title: str | None
    playlist_public_id: UUID
    playlist_title: str


def notify(
    session: Session, user_id: int, kind: NotificationKind, **links: Unpack[NotificationLinks]
) -> None:
    session.add(Notification(user_id=user_id, kind=kind, **links))


def notify_once_a_day(
    session: Session, user_id: int, kind: NotificationKind, **links: Unpack[NotificationLinks]
) -> None:
    same_news = sa.select(Notification.id).where(
        Notification.user_id == user_id,
        Notification.kind == kind,
        Notification.person_id.is_not_distinct_from(links.get("person_id")),
        Notification.playlist_public_id.is_not_distinct_from(links.get("playlist_public_id")),
        Notification.created_at > sa.func.now() - TIME_WITHOUT_THE_SAME_NEWS,
    )

    if session.scalar(same_news.limit(1)) is None:
        notify(session, user_id, kind, **links)
