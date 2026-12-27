from collections.abc import Sequence
from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import count_rows
from app.core.pages import Page, read_page
from app.core.schemas import find_named
from app.notifications import schemas
from app.notifications.models import Notification
from app.songs.cards import find_public_ids
from app.users.models import User
from app.users.service import find_makers


def select_notifications(user: User) -> sa.Select[Notification]:
    return (
        sa.select(Notification)
        .outerjoin(User, User.id == Notification.person_id)
        .where(Notification.user_id == user.id, User.block_reason.is_(None))
    )


def show_notifications(
    session: Session, notifications: Sequence[Notification]
) -> list[schemas.Notification]:
    person_ids = {entry.person_id for entry in notifications if entry.person_id is not None}
    people = find_makers(session, person_ids)
    song_ids = find_public_ids(session, [entry.song_id for entry in notifications])

    return [
        schemas.Notification(
            id=entry.public_id,
            kind=entry.kind,
            created_at=entry.created_at,
            is_read=entry.is_read,
            person=None if entry.person_id is None else people[entry.person_id],
            song=find_named(song_ids.get(entry.song_id), entry.song_title),
            playlist=find_named(entry.playlist_public_id, entry.playlist_title),
        )
        for entry in notifications
    ]


def read_notifications(
    session: Session, user: User, cursor: str | None
) -> Page[schemas.Notification]:
    return read_page(
        session,
        select_notifications(user),
        (Notification.created_at, Notification.id),
        cursor,
        lambda notifications: show_notifications(session, notifications),
    )


def count_unread(session: Session, user: User) -> schemas.NotificationCount:
    unread = select_notifications(user).where(Notification.is_read.is_(False))

    return schemas.NotificationCount(unread=count_rows(session, unread))


def mark_as_read(session: Session, user: User) -> None:
    session.execute(
        sa.update(Notification)
        .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    session.commit()


def delete_notifications(session: Session, user: User, until: datetime) -> None:
    session.execute(
        sa.delete(Notification).where(
            Notification.user_id == user.id, Notification.created_at <= until
        )
    )
    session.commit()
