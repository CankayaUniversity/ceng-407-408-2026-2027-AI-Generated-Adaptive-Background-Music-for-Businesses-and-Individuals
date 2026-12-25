from time import perf_counter

import pytest
from sqlalchemy.orm import Session

from app.core.database import engine
from app.player.models import Play
from app.songs.models import Like, Song
from app.songs.schemas import Genre
from app.users.models import Follow, User, UserStyle
from tests.samples import add_user, sign_in
from tests.suggestions.samples import add_public_song

SONGS = 300
PEOPLE = 40
SONGS_OF_A_PERSON = 30
MOST_SECONDS = 0.5
GENRES = list(Genre)
TAGS = ["calm", "guitar", "bright", "synth", "piano", "evening", "city", "rain"]


def make_score(number: int) -> float:
    return (number % 21 - 10) / 10


def add_different_song(number: int, maker: User) -> Song:
    return add_public_song(
        f"Song {number}",
        maker,
        valence=make_score(number),
        texture=make_score(number * 5),
        energy=make_score(number * 11),
        genre=GENRES[number % len(GENRES)],
        tempo=60 + number % 120,
        sound_tags=[TAGS[(number + step * step) % len(TAGS)] for step in range(3)],
    )


@pytest.fixture
def busy_person(user: User) -> User:
    makers = [add_user() for _ in range(PEOPLE)]
    songs = [add_different_song(number, makers[number % PEOPLE]) for number in range(SONGS)]

    with Session(engine) as session, session.begin():
        for person_number, person in enumerate([user, *makers]):
            for step in range(SONGS_OF_A_PERSON):
                song = songs[(person_number * 13 + step * 7) % SONGS]
                session.add(Like(user_id=person.id, song_id=song.id))
                session.add(Play(user_id=person.id, song_id=song.id))

        session.add_all(Follow(follower_id=user.id, followed_id=maker.id) for maker in makers)
        session.add_all(UserStyle(user_id=user.id, slug=genre) for genre in Genre)

    return user


def test_suggestions_among_many_songs_are_fast(busy_person: User) -> None:
    client = sign_in(busy_person)
    song_id = client.get("/api/home").json()["made_for_you"][0]["id"]

    for path in (
        "/api/home",
        f"/api/songs/{song_id}/similar",
        "/api/songs/closest?valence=0&texture=0&energy=0",
    ):
        times: list[float] = []

        for _ in range(5):
            start = perf_counter()
            response = client.get(path)
            times.append(perf_counter() - start)

            assert response.status_code == 200

        assert min(times) < MOST_SECONDS
