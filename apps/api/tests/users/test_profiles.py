from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.users.models import Follow, User, UserStyle
from tests.playlists.samples import add_playlist
from tests.samples import add_ready_song, add_user, change_user, save, sign_in


def follow(follower: User, followed: User) -> None:
    save(Follow(follower_id=follower.id, followed_id=followed.id))


def list_titles(client: TestClient, username: str) -> set[str]:
    answer = client.get(f"/api/users/{username}/songs")

    return {song["title"] for song in answer.json()["items"]}


def add_songs_of_each_visibility(user: User) -> None:
    for visibility in ("private", "unlisted", "public"):
        add_ready_song(user, title=visibility, visibility=visibility)


def test_a_visitor_reads_a_profile(client: TestClient, user: User, other_user: User) -> None:
    change_user(user, bio="Coffee and vinyl", venue_type="cafe")
    add_songs_of_each_visibility(user)
    follow(other_user, user)

    for visibility in ("private", "unlisted", "public"):
        add_playlist(user, visibility=visibility)

    assert client.get("/api/users/kule_kahve").json() == {
        "username": "kule_kahve",
        "name": "Kule Kahve",
        "picture": None,
        "venue_type": "cafe",
        "is_me": False,
        "is_followed": False,
        "bio": "Coffee and vinyl",
        "favourite_genres": [],
        "song_count": 1,
        "playlist_count": 1,
        "follower_count": 1,
        "following_count": 0,
    }


def test_a_profile_fits_its_viewer(user: User, other_user: User) -> None:
    follow(other_user, user)
    add_playlist(user)

    own = sign_in(user).get("/api/users/kule_kahve").json()
    followed = sign_in(other_user).get("/api/users/kule_kahve").json()
    not_followed = sign_in(user).get("/api/users/deniz_kaya").json()

    assert (own["is_me"], own["is_followed"]) == (True, False)
    assert (own["playlist_count"], followed["playlist_count"]) == (1, 0)
    assert (followed["is_me"], followed["is_followed"]) == (False, True)
    assert (not_followed["is_me"], not_followed["is_followed"]) == (False, False)
    assert not_followed["following_count"] == 1


def test_a_profile_shows_the_chosen_genres_and_no_other_style(
    client: TestClient, user: User
) -> None:
    with Session(engine) as session, session.begin():
        found = session.get_one(User, user.id)
        found.styles = [UserStyle(slug=slug) for slug in ("tarkan", "jazz", "bossa_nova")]

    profile = client.get("/api/users/kule_kahve")

    assert profile.json()["favourite_genres"] == ["bossa_nova", "jazz"]
    assert "tarkan" not in profile.text


def test_only_the_maker_sees_private_and_unlisted_songs_on_a_profile(
    client: TestClient, user: User, other_user: User
) -> None:
    add_songs_of_each_visibility(user)
    add_ready_song(user, title="hidden", visibility="public", hidden_at=datetime.now(UTC))
    add_ready_song(other_user, title="other", visibility="public")

    maker = sign_in(user)

    assert list_titles(client, "kule_kahve") == {"public"}
    assert list_titles(sign_in(other_user), "kule_kahve") == {"public"}
    assert list_titles(maker, "kule_kahve") == {"private", "unlisted", "public"}
    assert maker.get("/api/users/kule_kahve").json()["song_count"] == 3


def test_the_newest_song_of_a_person_comes_first(client: TestClient, user: User) -> None:
    for title in ("first", "second", "third"):
        add_ready_song(user, title=title, visibility="public")

    songs = client.get("/api/users/kule_kahve/songs").json()

    assert [song["title"] for song in songs["items"]] == ["third", "second", "first"]
    assert songs["next"] is None


@pytest.mark.parametrize("page", ["", "/songs", "/followers", "/following"])
def test_a_blocked_or_unknown_person_has_no_profile(
    page: str, user: User, other_user: User
) -> None:
    change_user(user, block_reason="Spam")
    viewer = sign_in(other_user)

    for username in ("kule_kahve", "nobody_here", "KULE", "a%00b"):
        answer = viewer.get(f"/api/users/{username}{page}")

        assert (answer.status_code, answer.json()["code"]) == (404, "not_found")


def test_a_blocked_person_is_in_no_list_and_in_no_count(user: User, other_user: User) -> None:
    blocked = add_user(name="Closed Account")
    follow(blocked, user)
    follow(user, blocked)
    change_user(blocked, block_reason="Spam")
    viewer = sign_in(other_user)

    profile = viewer.get("/api/users/kule_kahve").json()

    assert (profile["follower_count"], profile["following_count"]) == (0, 0)
    assert viewer.get("/api/users/kule_kahve/followers").json()["items"] == []
    assert viewer.get("/api/users/kule_kahve/following").json()["items"] == []
