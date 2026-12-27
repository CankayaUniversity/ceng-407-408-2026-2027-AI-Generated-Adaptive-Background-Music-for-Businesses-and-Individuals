from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.songs.models import Song
from app.songs.schemas import Genre
from app.users.models import User
from tests.samples import add_ready_song, add_user, change_user, sign_in, visit
from tests.songs.samples import add_song
from tests.suggestions.samples import (
    CALM_AND_ACOUSTIC,
    LOUD_AND_ELECTRONIC,
    add_public_song,
    like,
    read_titles,
)

pytestmark = pytest.mark.usefixtures("empty_database")


def list_similar_titles(song: Song, client: TestClient | None = None) -> list[object]:
    response = (client or visit()).get(f"/api/songs/{song.public_id}/similar")

    assert response.status_code == 200

    return read_titles(response.json())


def test_similar_songs_include_plays_and_creation_date() -> None:
    song = add_public_song("Start")
    other = add_public_song("Next", play_count=114)

    response = visit().get(f"/api/songs/{song.public_id}/similar")

    assert response.status_code == 200
    [suggestion] = response.json()
    assert suggestion["play_count"] == other.play_count
    assert datetime.fromisoformat(suggestion["made_at"]) == other.ended_at


def test_a_calm_acoustic_song_suggests_calm_acoustic_songs_first() -> None:
    song = add_public_song("Start", **CALM_AND_ACOUSTIC)

    add_public_song("Calm", **CALM_AND_ACOUSTIC)
    add_public_song("Loud", **LOUD_AND_ELECTRONIC)
    add_public_song("Almost calm", **(CALM_AND_ACOUSTIC | {"energy": -0.5, "genre": "acoustic"}))
    add_public_song("Loud too", **(LOUD_AND_ELECTRONIC | {"energy": 0.6}))

    assert list_similar_titles(song) == ["Calm", "Almost calm", "Loud too", "Loud"]


@pytest.mark.parametrize(
    ("closer", "farther"),
    [
        ({"energy": -0.7}, {"energy": -0.2}),
        ({"genre": Genre.FOLK}, {"genre": Genre.ACOUSTIC}),
        ({"genre": Genre.ACOUSTIC}, {"genre": Genre.HOUSE}),
        ({"sound_tags": ["calm", "guitar"]}, {"sound_tags": ["calm", "flute"]}),
        ({"sound_tags": ["calm", "flute"]}, {"sound_tags": ["flute", "flute"]}),
        ({"tempo": 70}, {"tempo": 90}),
        ({"tempo": 90}, {"tempo": 180}),
    ],
    ids=[
        "mood",
        "same genre",
        "related genre",
        "more shared tags",
        "one shared tag",
        "close tempo",
        "far tempo",
    ],
)
def test_each_part_of_the_music_counts(
    closer: dict[str, object], farther: dict[str, object]
) -> None:
    song = add_public_song("Start", **CALM_AND_ACOUSTIC)

    add_public_song("Closer", **(CALM_AND_ACOUSTIC | closer))
    add_public_song("Farther", **(CALM_AND_ACOUSTIC | farther))

    assert list_similar_titles(song) == ["Closer", "Farther"]


def test_a_song_that_the_same_people_like_moves_up() -> None:
    song = add_public_song("Start", **CALM_AND_ACOUSTIC)
    liked_together = add_public_song("Together", **(CALM_AND_ACOUSTIC | {"energy": -0.4}))
    liked_by_others = add_public_song("Others", **(CALM_AND_ACOUSTIC | {"energy": -0.6}))
    people = [add_user() for _ in range(3)]

    like(liked_by_others, *(add_user() for _ in range(3)))

    assert list_similar_titles(song) == ["Others", "Together"]

    like(song, *people)
    like(liked_together, *people)

    assert list_similar_titles(song) == ["Together", "Others"]


def test_one_shared_like_does_not_beat_the_music() -> None:
    song = add_public_song("Start", **CALM_AND_ACOUSTIC)
    loud = add_public_song("Loud", **LOUD_AND_ELECTRONIC)
    add_public_song("Calm", **CALM_AND_ACOUSTIC)
    person = add_user()

    like(song, person)
    like(loud, person)

    assert list_similar_titles(song) == ["Calm", "Loud"]


@pytest.mark.usefixtures("music_settings")
def test_only_public_songs_that_are_free_to_show_appear(user: User, other_user: User) -> None:
    song = add_public_song("Start")
    blocked = add_user()
    change_user(blocked, block_reason="Spam")

    add_public_song("Blocked", blocked)
    add_public_song("Hidden", hidden_at=datetime.now(UTC))
    add_song(user=user)

    for owner in (user, other_user):
        add_ready_song(owner, title="Private", visibility="private")
        add_ready_song(owner, title="Unlisted", visibility="unlisted")

    add_public_song("Public", other_user)

    assert list_similar_titles(song) == ["Public"]
    assert list_similar_titles(song, sign_in(user)) == ["Public"]


def test_a_private_song_suggests_songs_only_to_its_maker(user: User, other_user: User) -> None:
    song = add_ready_song(user, title="Private")
    add_public_song("Public")

    path = f"/api/songs/{song.public_id}/similar"

    assert list_similar_titles(song, sign_in(user)) == ["Public"]
    assert sign_in(other_user).get(path).status_code == 404
    assert visit().get(path).status_code == 404


def test_an_unknown_song_is_not_found(client: TestClient) -> None:
    assert client.get(f"/api/songs/{uuid4()}/similar").status_code == 404


def test_one_maker_does_not_fill_the_first_places(user: User) -> None:
    song = add_public_song("Start", **CALM_AND_ACOUSTIC)

    for number in range(12):
        add_public_song(f"Same maker {number}", user, **CALM_AND_ACOUSTIC)

    for number in range(8):
        add_public_song(f"Other maker {number}", **LOUD_AND_ELECTRONIC)

    titles = list_similar_titles(song)

    assert titles[:3] == ["Same maker 11", "Same maker 10", "Same maker 9"]
    assert [str(title).startswith("Other") for title in titles[3:10]] == [True] * 7
    assert len(titles) == len(set(titles)) == 20


def test_the_songs_of_the_only_maker_all_appear(user: User) -> None:
    song = add_public_song("Start", user)

    for number in range(5):
        add_public_song(f"Song {number}", user)

    assert len(list_similar_titles(song)) == 5


def test_the_only_song_has_no_similar_songs() -> None:
    assert list_similar_titles(add_public_song("Start")) == []


def test_equal_songs_keep_their_order() -> None:
    song = add_public_song("Start")
    people = [add_user() for _ in range(3)]
    like(song, *people)

    for number in range(25):
        like(add_public_song(f"Song {number}"), *people)

    assert [list_similar_titles(song) for _ in range(3)] == [
        [f"Song {number}" for number in range(24, 4, -1)]
    ] * 3


def test_a_card_belongs_to_its_viewer(user: User) -> None:
    song = add_public_song("Start")
    own_song = add_public_song("Own", user)
    like(own_song, user)

    path = f"/api/songs/{song.public_id}/similar"
    [card] = sign_in(user).get(path).json()
    [card_for_nobody] = visit().get(path).json()

    assert (card["is_mine"], card["is_liked"]) == (True, True)
    assert (card_for_nobody["is_mine"], card_for_nobody["is_liked"]) == (False, False)
