from datetime import UTC, datetime
from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.errors import NotFound
from app.songs.cards import find_visible_song, make_song_cards, select_listed_songs
from app.songs.models import Like, Song
from app.users.models import User
from tests.samples import add_ready_song, add_user, change_user, count_queries, save
from tests.songs.samples import add_song


def list_titles(viewer: User | None) -> set[str | None]:
    with Session(engine) as session:
        return {song.title for song in session.scalars(select_listed_songs(viewer))}


def can_open(song: Song, viewer: User | None) -> bool:
    with Session(engine) as session:
        try:
            return find_visible_song(session, viewer, song.public_id).id == song.id
        except NotFound:
            return False


def add_songs_of_each_visibility(user: User) -> list[Song]:
    return [
        add_ready_song(user, title=visibility, visibility=visibility)
        for visibility in ("private", "unlisted", "public")
    ]


def test_a_list_has_the_own_songs_and_the_public_songs(user: User, other_user: User) -> None:
    add_songs_of_each_visibility(user)

    assert list_titles(user) == {"private", "unlisted", "public"}
    assert list_titles(other_user) == {"public"}
    assert list_titles(None) == {"public"}


def test_a_link_opens_own_public_and_unlisted_songs(user: User, other_user: User) -> None:
    songs = add_songs_of_each_visibility(user)

    assert [can_open(song, user) for song in songs] == [True, True, True]
    assert [can_open(song, other_user) for song in songs] == [False, True, True]
    assert [can_open(song, None) for song in songs] == [False, True, True]


def test_a_hidden_song_is_in_no_list_and_opens_only_for_its_maker(
    user: User, other_user: User
) -> None:
    song = add_ready_song(user, visibility="public", hidden_at=datetime.now(UTC))

    assert list_titles(user) == list_titles(other_user) == set()
    assert [can_open(song, viewer) for viewer in (user, other_user, None)] == [True, False, False]


def test_the_songs_of_a_blocked_person_are_gone(user: User, other_user: User) -> None:
    song = add_ready_song(user, visibility="public")

    change_user(user, block_reason="Spam")

    assert list_titles(other_user) == set()
    assert not can_open(song, other_user)
    assert not can_open(song, None)


@pytest.mark.usefixtures("music_settings")
def test_a_song_that_is_not_ready_is_in_no_list(user: User) -> None:
    song = add_song(user=user)

    assert list_titles(user) == set()
    assert not can_open(song, user)


def test_an_unknown_song_is_not_found(user: User) -> None:
    with Session(engine) as session, pytest.raises(NotFound):
        find_visible_song(session, user, uuid4())


def test_a_card_shows_the_song_to_its_viewer(user: User, other_user: User) -> None:
    own = add_ready_song(user, title="Own", valence=-1, genre="jazz")
    other = add_ready_song(other_user, title="Other", visibility="public")
    save(Like(user_id=user.id, song_id=other.id))
    save(Like(user_id=other_user.id, song_id=own.id))

    with Session(engine) as session:
        first, second = make_song_cards(session, [own, other], user)

        [for_nobody] = make_song_cards(session, [other], None)

    assert first.model_dump(mode="json") == {
        "valence": -1,
        "texture": -0.6,
        "energy": -0.3,
        "id": str(own.public_id),
        "title": "Own",
        "maker": {"username": "kule_kahve", "name": "Kule Kahve", "picture": None},
        "genre": "jazz",
        "length_ms": 119_000,
        "visibility": "private",
        "is_mine": True,
        "is_liked": False,
    }
    assert (second.maker.name, second.is_mine, second.is_liked) == ("Deniz Kaya", False, True)
    assert (for_nobody.is_mine, for_nobody.is_liked) == (False, False)


@pytest.mark.usefixtures("empty_database")
def test_many_songs_need_no_more_queries_than_one() -> None:
    songs = [add_ready_song(add_user()) for _ in range(5)]
    viewer = add_user()
    counts: list[int] = []

    for shown in (songs[:1], songs):
        with count_queries() as queries, Session(engine) as session:
            make_song_cards(session, shown, viewer)

        counts.append(len(queries))

    assert counts[0] == counts[1]
