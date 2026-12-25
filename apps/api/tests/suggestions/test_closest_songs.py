from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from app.users.models import User
from tests.samples import add_ready_song, change_user, sign_in
from tests.songs.samples import add_song
from tests.suggestions.samples import add_public_song, read_titles

CALM = {"valence": 0.2, "texture": -0.9, "energy": -0.8}


def list_closest_titles(user: User, mood: dict[str, float]) -> list[object]:
    response = sign_in(user).get("/api/songs/closest", params=mood)

    assert response.status_code == 200

    return read_titles(response.json())


def test_the_songs_with_the_smallest_distance_come_first(user: User) -> None:
    add_public_song("Far", valence=0.2, texture=0.9, energy=0.9)
    add_public_song("Near", valence=0.2, texture=-0.9, energy=-0.6)
    add_public_song("Exact", **CALM)
    add_public_song("Middle", valence=-0.6, texture=-0.9, energy=-0.8)

    assert list_closest_titles(user, CALM) == ["Exact", "Near", "Middle", "Far"]


@pytest.mark.usefixtures("music_settings")
def test_a_person_gets_own_and_public_songs(user: User, other_user: User) -> None:
    for owner, name in ((user, "Own"), (other_user, "Other")):
        for visibility in ("private", "unlisted", "public"):
            add_ready_song(owner, title=f"{name} {visibility}", visibility=visibility)

    add_public_song("Hidden", hidden_at=datetime.now(UTC))
    add_song(user=user)

    assert set(list_closest_titles(user, CALM)) == {
        "Own private",
        "Own unlisted",
        "Own public",
        "Other public",
    }


def test_songs_of_a_blocked_person_are_gone(user: User, other_user: User) -> None:
    add_public_song("Blocked", other_user)
    change_user(other_user, block_reason="Spam")

    assert list_closest_titles(user, CALM) == []


def test_the_list_has_twenty_songs_in_a_stable_order(user: User) -> None:
    for number in range(25):
        add_public_song(f"Song {number}", **CALM)

    assert [list_closest_titles(user, CALM) for _ in range(3)] == [
        [f"Song {number}" for number in range(24, 4, -1)]
    ] * 3


@pytest.mark.parametrize(
    "mood",
    [{}, {"valence": 0, "texture": 0}, CALM | {"energy": 1.1}, CALM | {"energy": "nan"}],
    ids=["no mood", "a missing score", "too much energy", "not a number"],
)
def test_a_wrong_mood_is_refused(user: User, mood: dict[str, float]) -> None:
    response = sign_in(user).get("/api/songs/closest", params=mood)

    assert response.status_code == 422
    assert response.json()["code"] == "wrong_input"


def test_a_visitor_has_no_closest_songs(client: TestClient) -> None:
    assert client.get("/api/songs/closest", params=CALM).status_code == 401
