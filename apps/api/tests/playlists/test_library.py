from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.notifications.models import Notification
from app.users.models import User
from tests.playlists.samples import (
    add_playlist,
    change_playlist,
    find_address,
    list_songs,
    read_details,
)
from tests.samples import add_ready_song, add_user, change_user, sign_in

START = datetime(2026, 5, 1, 12, tzinfo=UTC)


def list_titles(client: TestClient, path: str = "/api/playlists") -> list[str]:
    return [card["title"] for card in client.get(path).json()["items"]]


def find_notifications() -> list[Notification]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(Notification)))


def test_the_library_has_the_own_and_the_saved_playlists_newest_first(
    user: User, other_user: User
) -> None:
    add_playlist(user, title="Old", created_at=START)
    add_playlist(user, title="New", created_at=START + timedelta(days=1))
    saved = add_playlist(other_user, title="Saved", visibility="unlisted", created_at=START)
    add_playlist(other_user, title="Not saved", visibility="public")
    client = sign_in(user)

    for _ in range(2):
        assert client.put(f"{find_address(saved)}/save").status_code == 204

    assert list_titles(client) == ["Saved", "New", "Old"]
    assert read_details(client, saved).is_saved

    for _ in range(2):
        assert client.delete(f"{find_address(saved)}/save").status_code == 204

    assert list_titles(client) == ["New", "Old"]


def test_a_saved_playlist_leaves_the_library_when_it_is_private_or_hidden(
    user: User, other_user: User
) -> None:
    saved = add_playlist(other_user, title="Saved", visibility="public")
    client = sign_in(user)
    client.put(f"{find_address(saved)}/save")

    change_playlist(saved, visibility="private")

    assert list_titles(client) == []

    change_playlist(saved, visibility="public", hidden_at=datetime.now(UTC))

    assert list_titles(client) == []

    change_playlist(saved, hidden_at=None)

    assert list_titles(client) == ["Saved"]


def test_the_saved_playlists_of_another_person_change_nothing(user: User, other_user: User) -> None:
    playlist = add_playlist(user, title="Mine", visibility="public")
    sign_in(other_user).put(f"{find_address(playlist)}/save")
    client = sign_in(user)

    assert list_titles(client) == ["Mine"]
    assert not read_details(client, playlist).is_saved


def test_an_own_playlist_cannot_be_saved(user: User) -> None:
    playlist = add_playlist(user)

    assert sign_in(user).put(f"{find_address(playlist)}/save").status_code == 422


def test_a_large_library_comes_in_pages(user: User) -> None:
    for _ in range(51):
        add_playlist(user)

    client = sign_in(user)
    first = client.get("/api/playlists").json()
    second = client.get("/api/playlists", params={"cursor": first["next"]}).json()

    assert (len(first["items"]), len(second["items"]), second["next"]) == (50, 1, None)


def test_a_copy_is_private_and_remembers_the_first_maker(user: User, other_user: User) -> None:
    shared = add_ready_song(user, title="Shared", visibility="public")
    secret = add_ready_song(user, title="Secret")
    own = add_ready_song(other_user, title="Own")
    original = add_playlist(user, own, secret, shared, visibility="unlisted")

    response = sign_in(other_user).post(f"{find_address(original)}/copy")
    copy = response.json()

    assert response.status_code == 201
    assert (copy["title"], copy["description"]) == ("Rainy Evening", "Slow")
    assert (copy["visibility"], copy["is_mine"]) == ("private", True)
    assert [entry["song"]["title"] for entry in copy["entries"]] == ["Own", "Shared"]
    assert copy["first_maker"]["name"] == "Kule Kahve"
    assert list_songs(original) == ["Own", "Secret", "Shared"]

    [notification] = find_notifications()

    assert (notification.user_id, notification.kind) == (user.id, "playlist_copied")
    assert notification.person_id == other_user.id
    assert notification.playlist_public_id == original.public_id
    assert notification.playlist_title == "Rainy Evening"


def test_a_copy_of_a_copy_names_the_first_maker_and_notifies_the_second(
    user: User, other_user: User
) -> None:
    second = add_playlist(other_user, first_maker_id=user.id, visibility="public")

    copy = sign_in(add_user(name="Ada Aksoy")).post(f"{find_address(second)}/copy").json()

    [notification] = find_notifications()

    assert copy["first_maker"]["name"] == "Kule Kahve"
    assert notification.user_id == other_user.id


def test_copies_of_one_playlist_are_news_one_time_in_a_day(user: User, other_user: User) -> None:
    first, second = (add_playlist(user, title=title, visibility="public") for title in "AB")
    client = sign_in(other_user)

    for playlist in (first, first, second, first, second):
        assert client.post(f"{find_address(playlist)}/copy").status_code == 201

    sign_in(add_user(name="Ada Aksoy")).post(f"{find_address(first)}/copy")

    assert [news.playlist_title for news in find_notifications()] == ["A", "B", "A"]


def test_a_copy_of_an_own_playlist_notifies_nobody(user: User) -> None:
    playlist = add_playlist(user)

    assert sign_in(user).post(f"{find_address(playlist)}/copy").status_code == 201
    assert find_notifications() == []


def test_a_profile_lists_only_public_playlists_to_others(
    user: User, other_user: User, client: TestClient
) -> None:
    for step, visibility in enumerate(("private", "unlisted", "public")):
        add_playlist(
            user,
            title=visibility,
            visibility=visibility,
            created_at=START + timedelta(days=step),
        )

    add_playlist(other_user, title="Other", visibility="public")
    path = "/api/users/kule_kahve/playlists"

    assert list_titles(sign_in(user), path) == ["public", "unlisted", "private"]
    assert list_titles(sign_in(other_user), path) == ["public"]
    assert list_titles(client, path) == ["public"]


@pytest.mark.usefixtures("empty_database")
def test_an_unknown_or_blocked_person_has_no_playlists(client: TestClient) -> None:
    blocked = add_user(name="Mert Demir")
    change_user(blocked, block_reason="Spam")

    for username in ("mert_demir", "nobody"):
        assert client.get(f"/api/users/{username}/playlists").status_code == 404
