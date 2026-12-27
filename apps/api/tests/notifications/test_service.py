from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.notifications.models import Notification
from app.notifications.schemas import NotificationKind
from app.notifications.service import notify
from app.songs.models import Song
from app.users.models import User
from tests.samples import add_ready_song, save

KINDS_WITHOUT_A_LINK = {
    NotificationKind.REPORT_DECIDED,
    NotificationKind.REPORT_ACCEPTED,
    NotificationKind.REPORT_REFUSED,
    NotificationKind.QUESTION_READ,
}


def find_notifications() -> list[Notification]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(Notification).order_by(Notification.id)))


def test_a_notification_starts_unread_with_its_links(user: User, other_user: User) -> None:
    song = add_ready_song(user)
    playlist_public_id = uuid4()

    with Session(engine) as session, session.begin():
        notify(
            session, user.id, NotificationKind.SONG_READY, song_id=song.id, song_title=song.title
        )
        notify(
            session,
            user.id,
            NotificationKind.PLAYLIST_COPIED,
            person_id=other_user.id,
            playlist_public_id=playlist_public_id,
            playlist_title="Rainy Evening",
        )

    ready, copied = find_notifications()

    assert (ready.kind, ready.song_id) == (NotificationKind.SONG_READY, song.id)
    assert ready.song_title == song.title
    assert (ready.person_id, ready.playlist_public_id, ready.playlist_title) == (None, None, None)
    assert not ready.is_read
    assert ready.created_at.tzinfo is not None

    assert (copied.kind, copied.person_id) == (NotificationKind.PLAYLIST_COPIED, other_user.id)
    assert (copied.playlist_public_id, copied.playlist_title) == (
        playlist_public_id,
        "Rainy Evening",
    )


def test_a_notification_goes_away_with_a_transaction_that_fails(user: User) -> None:
    with Session(engine) as session:
        notify(session, user.id, NotificationKind.QUESTION_READ)
        session.flush()
        session.rollback()

    assert find_notifications() == []


@pytest.mark.parametrize("kind", sorted(set(NotificationKind) - KINDS_WITHOUT_A_LINK))
def test_the_database_refuses_a_notification_without_its_link(
    kind: NotificationKind, user: User
) -> None:
    with pytest.raises(IntegrityError), Session(engine) as session, session.begin():
        notify(session, user.id, kind)


def test_the_database_refuses_a_ready_song_without_a_title(user: User) -> None:
    song = add_ready_song(user)

    with pytest.raises(IntegrityError), Session(engine) as session, session.begin():
        notify(session, user.id, NotificationKind.SONG_READY, song_id=song.id)


def test_the_database_refuses_a_copy_without_its_playlist(user: User, other_user: User) -> None:
    with pytest.raises(IntegrityError), Session(engine) as session, session.begin():
        notify(session, user.id, NotificationKind.PLAYLIST_COPIED, person_id=other_user.id)


def test_the_database_refuses_a_playlist_without_a_title(user: User) -> None:
    with pytest.raises(IntegrityError):
        save(
            Notification(
                user_id=user.id, kind=NotificationKind.QUESTION_READ, playlist_public_id=uuid4()
            )
        )


def test_a_notification_goes_away_with_its_person_or_its_song(user: User, other_user: User) -> None:
    song = add_ready_song(user)

    with Session(engine) as session, session.begin():
        notify(session, user.id, NotificationKind.NEW_FOLLOWER, person_id=other_user.id)
        notify(session, user.id, NotificationKind.SONG_FAILED, song_id=song.id)
        notify(session, other_user.id, NotificationKind.QUESTION_READ)

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == other_user.id))
        connection.execute(sa.delete(Song).where(Song.id == song.id))

    assert find_notifications() == []
