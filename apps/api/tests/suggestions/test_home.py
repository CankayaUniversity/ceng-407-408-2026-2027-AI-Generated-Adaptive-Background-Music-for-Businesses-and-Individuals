from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.moods.schemas import Scores
from app.suggestions.home import list_songs_made_for
from app.users.models import Follow, User, UserStyle
from tests.moods.samples import add_mood
from tests.samples import (
    add_ready_song,
    add_user,
    change_user,
    save,
    sign_in,
    write_site_choices,
)
from tests.songs.samples import add_song
from tests.suggestions.samples import (
    CALM_AND_ACOUSTIC,
    LOUD_AND_ELECTRONIC,
    add_public_song,
    like,
    play,
    read_titles,
)

LISTS = [
    "made_for_you",
    "from_people_you_follow",
    "recently_played",
    "your_songs",
    "popular_songs",
]


def read_home(user: User) -> dict[str, list[object]]:
    response = sign_in(user).get("/api/home")

    assert response.status_code == 200

    return {name: read_titles(response.json()[name]) for name in LISTS}


def list_titles_for_mood(user: User, mood: Scores) -> list[str | None]:
    with Session(engine) as session:
        songs = list_songs_made_for(session, session.get_one(User, user.id), mood)

        return [song.title for song in songs]


def follow(follower: User, followed: User) -> None:
    save(Follow(follower_id=follower.id, followed_id=followed.id))


def test_an_empty_site_has_an_empty_home(user: User) -> None:
    assert sign_in(user).get("/api/home").json() == {"last_mood": None} | {
        name: [] for name in LISTS
    }


def test_a_visitor_has_no_home(client: TestClient) -> None:
    assert client.get("/api/home").status_code == 401


def test_likes_decide_what_is_made_for_a_person(user: User, other_user: User) -> None:
    calm = add_public_song("Liked calm", **CALM_AND_ACOUSTIC)
    loud = add_public_song("Liked loud", **LOUD_AND_ELECTRONIC)
    add_public_song("Calm", **CALM_AND_ACOUSTIC)
    add_public_song("Loud", **LOUD_AND_ELECTRONIC)

    like(calm, user)
    like(loud, other_user)

    calm_titles = read_home(user)["made_for_you"]
    loud_titles = read_home(other_user)["made_for_you"]

    assert calm_titles.index("Calm") < calm_titles.index("Loud")
    assert loud_titles.index("Loud") < loud_titles.index("Calm")


def test_newer_plays_count_more_for_a_person(user: User) -> None:
    play(add_public_song("Played calm", **CALM_AND_ACOUSTIC), user, days_ago=20)
    play(add_public_song("Played loud", **LOUD_AND_ELECTRONIC), user, days_ago=2)
    add_public_song("Loud", **LOUD_AND_ELECTRONIC)
    add_public_song("Calm", **CALM_AND_ACOUSTIC)

    titles = read_home(user)["made_for_you"]

    assert titles.index("Loud") < titles.index("Calm")


def test_a_song_of_the_last_day_and_an_own_song_are_not_made_for_a_person(user: User) -> None:
    add_public_song("Own", user)
    play(add_public_song("An hour ago"), user, days_ago=1 / 24)
    play(add_public_song("Two days ago"), user, days_ago=2)
    add_public_song("New")

    assert set(read_home(user)["made_for_you"]) == {"Two days ago", "New"}


def test_the_last_mood_decides_for_a_new_person(user: User) -> None:
    add_public_song("Calm", **CALM_AND_ACOUSTIC)
    add_public_song("Loud", **LOUD_AND_ELECTRONIC)

    calm = Scores(valence=0, texture=-1, energy=-1)
    loud = Scores(valence=0, texture=1, energy=1)

    assert list_titles_for_mood(user, calm) == ["Calm", "Loud"]
    assert list_titles_for_mood(user, loud) == ["Loud", "Calm"]


def test_home_shows_the_newest_mood_and_songs_for_it(user: User, other_user: User) -> None:
    add_public_song("Calm", **CALM_AND_ACOUSTIC)
    add_public_song("Loud", **LOUD_AND_ELECTRONIC)
    add_mood(user, valence=0, texture=-1, energy=-1)
    newest = add_mood(user, valence=0, texture=1, energy=1)
    add_mood(other_user, valence=0, texture=-1, energy=-1)

    home = sign_in(user).get("/api/home").json()

    assert home["last_mood"]["id"] == str(newest.public_id)
    assert read_titles(home["made_for_you"]) == ["Loud", "Calm"]


def test_the_chosen_genres_decide_for_a_new_person(user: User) -> None:
    save(UserStyle(user_id=user.id, slug="jazz"))

    for genre in ("jazz", "soul", "rock"):
        add_public_song(genre, genre=genre)

    assert read_home(user)["made_for_you"] == ["jazz", "soul", "rock"]


def test_a_person_without_a_taste_gets_popular_songs(user: User) -> None:
    popular = add_public_song("Popular")
    add_public_song("New")
    like(popular, add_user())

    assert read_home(user)["made_for_you"] == ["Popular", "New"]


def test_one_maker_does_not_fill_a_list(user: User, other_user: User) -> None:
    follow(user, other_user)

    for number in range(12):
        add_public_song(f"Same maker {number}", other_user)

    for number in range(7):
        maker = add_user()
        follow(user, maker)
        ended_at = datetime.now(UTC) - timedelta(days=1)
        add_public_song(f"Other maker {number}", maker, ended_at=ended_at)

    home = read_home(user)

    for name in ("made_for_you", "from_people_you_follow", "popular_songs"):
        same_maker = [title for title in home[name] if str(title).startswith("Same")]

        assert (len(home[name]), len(same_maker)) == (10, 3)


def test_new_songs_come_from_people_that_a_person_follows(user: User, other_user: User) -> None:
    follow(user, other_user)
    follow(other_user, user)

    add_public_song("Old", other_user, ended_at=datetime.now(UTC) - timedelta(days=3))
    add_public_song("New", other_user)
    add_public_song("Somebody", add_user())

    assert read_home(user)["from_people_you_follow"] == ["New", "Old"]


def test_a_song_that_was_played_often_appears_one_time(user: User, other_user: User) -> None:
    first, second = add_public_song("First"), add_public_song("Second")

    play(first, user, days_ago=3)
    play(second, user, days_ago=2)
    play(first, user, days_ago=1)
    play(add_public_song("Not mine"), other_user)

    assert read_home(user)["recently_played"] == ["First", "Second"]


@pytest.mark.usefixtures("music_settings")
def test_own_songs_are_the_newest_songs_of_the_person(user: User, other_user: User) -> None:
    write_site_choices(songs_each_day=20)

    for number in range(12):
        add_ready_song(user, title=f"Song {number}")

    add_song(user=user)
    add_public_song("Other", other_user)

    assert read_home(user)["your_songs"] == [f"Song {number}" for number in range(11, 1, -1)]


def test_popular_songs_reach_many_people_and_not_one_person_many_times(user: User) -> None:
    repeated, loved, earlier = (
        add_public_song(title) for title in ("Repeated", "Loved", "Earlier")
    )

    for _ in range(5):
        play(repeated, user)
        play(earlier, add_user(), days_ago=40)

    like(loved, add_user())
    play(loved, add_user())

    assert read_home(user)["popular_songs"] == ["Loved", "Repeated", "Earlier"]


@pytest.mark.parametrize("reason", ["private", "unlisted", "hidden", "blocked"])
def test_a_song_that_other_people_cannot_see_is_never_on_their_home(
    reason: str, user: User, other_user: User
) -> None:
    song = add_ready_song(
        other_user,
        visibility=reason if reason in {"private", "unlisted"} else "public",
        hidden_at=datetime.now(UTC) if reason == "hidden" else None,
    )

    if reason == "blocked":
        change_user(other_user, block_reason="Spam")

    follow(user, other_user)
    like(song, user, add_user())
    play(song, user, days_ago=2)

    assert read_home(user) == {name: [] for name in LISTS}
