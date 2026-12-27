from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.notifications.models import Notification
from app.notifications.schemas import NotificationKind
from app.users.models import User
from tests.samples import add_ready_song, change_user, save, sign_in

NEWS = "/api/notifications"


def add_news(user: User, kind: NotificationKind, **links: object) -> Notification:
    return save(Notification(user_id=user.id, kind=kind, **links))


def count_unread(client: TestClient) -> int:
    count = client.get(f"{NEWS}/count").json()["unread"]

    assert isinstance(count, int)

    return count


def test_the_newest_notification_comes_first_with_its_links(user: User, other_user: User) -> None:
    song = add_ready_song(user)
    playlist_id = uuid4()

    first = add_news(user, NotificationKind.SONG_READY, song_id=song.id, song_title=song.title)
    add_news(
        user,
        NotificationKind.PLAYLIST_COPIED,
        person_id=other_user.id,
        playlist_public_id=playlist_id,
        playlist_title="Rainy Evening",
    )

    copied, ready = sign_in(user).get(NEWS).json()["items"]

    assert ready == {
        "id": str(first.public_id),
        "kind": "song_ready",
        "created_at": ready["created_at"],
        "is_read": False,
        "person": None,
        "song": {"id": str(song.public_id), "title": "Quiet Rain"},
        "playlist": None,
    }
    assert datetime.fromisoformat(ready["created_at"]).astimezone(UTC) == first.created_at
    assert copied["person"] == {"username": "deniz_kaya", "name": "Deniz Kaya", "picture": None}
    assert copied["song"] is None
    assert copied["playlist"] == {"id": str(playlist_id), "title": "Rainy Evening"}


def test_a_song_without_a_title_is_still_news(user: User) -> None:
    song = add_ready_song(user, state="failed", failure_reason="other", title=None)
    add_news(user, NotificationKind.SONG_FAILED, song_id=song.id)

    [failed] = sign_in(user).get(NEWS).json()["items"]

    assert failed["song"] == {"id": str(song.public_id), "title": None}


def test_each_person_reads_only_the_own_notifications(user: User, other_user: User) -> None:
    add_news(user, NotificationKind.REPORT_DECIDED)
    add_news(other_user, NotificationKind.QUESTION_READ)
    reader, other_reader = sign_in(user), sign_in(other_user)

    assert reader.get(NEWS).json()["items"][0]["kind"] == "report_decided"
    assert reader.post(f"{NEWS}/read").status_code == 204

    assert count_unread(reader) == 0
    assert [entry["is_read"] for entry in reader.get(NEWS).json()["items"]] == [True]
    assert count_unread(other_reader) == 1
    assert [entry["is_read"] for entry in other_reader.get(NEWS).json()["items"]] == [False]


def test_news_of_a_blocked_person_is_gone(user: User, other_user: User) -> None:
    add_news(user, NotificationKind.NEW_FOLLOWER, person_id=other_user.id)
    reader = sign_in(user)

    assert count_unread(reader) == 1

    change_user(other_user, block_reason="Spam")

    assert count_unread(reader) == 0
    assert reader.get(NEWS).json()["items"] == []


@pytest.mark.parametrize(("method", "page"), [("GET", ""), ("GET", "/count"), ("POST", "/read")])
def test_a_visitor_has_no_notifications(method: str, page: str, client: TestClient) -> None:
    assert client.request(method, f"{NEWS}{page}").status_code == 401
