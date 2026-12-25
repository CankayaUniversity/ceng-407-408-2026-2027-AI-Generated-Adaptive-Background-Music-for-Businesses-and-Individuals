import pytest
from sqlalchemy.orm import Session

from app.core.database import engine
from app.moods.schemas import Scores
from app.songs.models import Song
from app.suggestions.taste import Wanted, find_taste
from app.suggestions.weights import CHOSEN_STYLES_WEIGHT, SONGS_IN_A_TASTE
from app.users.models import User, UserStyle
from tests.samples import save
from tests.suggestions.samples import add_public_song, like, play


def read_taste(user: User, last_mood: Scores | None = None) -> list[Wanted]:
    with Session(engine) as session:
        return find_taste(session, session.get_one(User, user.id), last_mood)


def find_order(user: User, *songs: Song) -> list[str | None]:
    titles = {song.id: song.title for song in songs}

    return [titles[wanted.song_id] for wanted in read_taste(user) if wanted.song_id is not None]


def test_a_new_person_has_no_taste(user: User) -> None:
    assert read_taste(user) == []


def test_a_like_counts_more_than_a_play_and_a_new_play_more_than_an_old_one(user: User) -> None:
    old, new, liked = (add_public_song(title) for title in ("Old", "New", "Liked"))

    play(old, user, days_ago=14)
    play(new, user, days_ago=1)
    like(liked, user)

    assert find_order(user, old, new, liked) == ["Liked", "New", "Old"]


def test_a_song_that_never_stops_does_not_become_the_whole_taste(user: User) -> None:
    often, liked_and_played = add_public_song("Often"), add_public_song("Liked and played")

    for _ in range(20):
        play(often, user)

    for _ in range(3):
        play(liked_and_played, user)

    like(liked_and_played, user)

    assert find_order(user, often, liked_and_played) == ["Liked and played", "Often"]


def test_a_play_of_an_earlier_month_does_not_count(user: User) -> None:
    play(add_public_song("Earlier"), user, days_ago=40)

    assert read_taste(user) == []


def test_the_actions_of_other_people_do_not_count(user: User, other_user: User) -> None:
    song = add_public_song("Song")
    like(song, other_user)
    play(song, other_user)

    assert read_taste(user) == []


def test_a_taste_has_a_limited_number_of_songs(user: User) -> None:
    for number in range(SONGS_IN_A_TASTE + 5):
        like(add_public_song(f"Song {number}"), user)

    assert len(read_taste(user)) == SONGS_IN_A_TASTE


def test_the_last_mood_and_the_genres_of_the_chosen_styles_belong_to_the_taste(user: User) -> None:
    for slug in ("jazz", "melike_sahin", "soul"):
        save(UserStyle(user_id=user.id, slug=slug))

    mood, first, second = read_taste(user, Scores(valence=0.1, texture=0.2, energy=0.3))

    assert (mood.valence, mood.texture, mood.energy, mood.genre) == (0.1, 0.2, 0.3, None)
    assert [first.genre, second.genre] == ["jazz", "soul"]
    assert first.weight + second.weight == pytest.approx(CHOSEN_STYLES_WEIGHT)
