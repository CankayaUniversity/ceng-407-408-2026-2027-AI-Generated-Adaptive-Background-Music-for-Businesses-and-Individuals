from datetime import UTC, datetime
from uuid import uuid4

import pytest
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.errors import NotFound
from app.playlists.cards import (
    find_visible_playlist,
    make_playlist_cards,
    make_playlist_details,
    select_listed_playlists,
)
from app.playlists.models import Playlist, PlaylistSave
from app.playlists.schemas import PlaylistCard, PlaylistDetails
from app.users.models import User
from tests.playlists.samples import add_playlist
from tests.samples import add_ready_song, add_user, change_user, count_queries, save

VISIBILITIES = ("private", "unlisted", "public")


def list_titles(viewer: User | None) -> set[str]:
    with Session(engine) as session:
        return {playlist.title for playlist in session.scalars(select_listed_playlists(viewer))}


def can_open(playlist: Playlist, viewer: User | None) -> bool:
    with Session(engine) as session:
        try:
            return find_visible_playlist(session, viewer, playlist.public_id).id == playlist.id
        except NotFound:
            return False


def make_cards(viewer: User | None, *playlists: Playlist) -> list[PlaylistCard]:
    with Session(engine) as session:
        return make_playlist_cards(session, playlists, viewer)


def make_details(viewer: User | None, playlist: Playlist) -> PlaylistDetails:
    with Session(engine) as session:
        return make_playlist_details(session, playlist, viewer)


def test_lists_and_links_follow_the_visibility(user: User, other_user: User) -> None:
    playlists = [add_playlist(user, title=name, visibility=name) for name in VISIBILITIES]

    assert list_titles(user) == set(VISIBILITIES)
    assert list_titles(other_user) == list_titles(None) == {"public"}

    assert [can_open(playlist, user) for playlist in playlists] == [True, True, True]
    assert [can_open(playlist, other_user) for playlist in playlists] == [False, True, True]
    assert [can_open(playlist, None) for playlist in playlists] == [False, True, True]


def test_a_hidden_playlist_is_in_no_list_and_opens_only_for_its_maker(
    user: User, other_user: User
) -> None:
    playlist = add_playlist(user, visibility="public", hidden_at=datetime.now(UTC))

    assert list_titles(user) == list_titles(other_user) == set()
    assert [can_open(playlist, viewer) for viewer in (user, other_user, None)] == [
        True,
        False,
        False,
    ]


def test_a_deleted_playlist_is_gone_for_everyone(user: User, other_user: User) -> None:
    playlist = add_playlist(user, visibility="public", deleted_at=datetime.now(UTC))

    assert list_titles(user) == list_titles(other_user) == set()
    assert not any(can_open(playlist, viewer) for viewer in (user, other_user, None))


def test_the_playlists_of_a_blocked_person_are_gone(user: User, other_user: User) -> None:
    playlist = add_playlist(user, visibility="public")

    change_user(user, block_reason="Spam")

    assert list_titles(other_user) == set()
    assert not can_open(playlist, other_user)


def test_an_unknown_playlist_is_not_found(user: User) -> None:
    with Session(engine) as session, pytest.raises(NotFound):
        find_visible_playlist(session, user, uuid4())


def test_a_card_shows_the_first_four_songs_that_the_viewer_may_see(
    user: User, other_user: User
) -> None:
    songs = [
        add_ready_song(user, valence=step / 10, real_length_ms=60_000, visibility=visibility)
        for step, visibility in enumerate(["private", *["public"] * 5])
    ]
    playlist = add_playlist(user, *songs, visibility="public")
    save(PlaylistSave(user_id=other_user.id, playlist_id=playlist.id))

    [for_owner] = make_cards(user, playlist)
    [for_other] = make_cards(other_user, playlist)
    [for_nobody] = make_cards(None, playlist)

    assert for_other.model_dump(mode="json") == {
        "id": str(playlist.public_id),
        "title": "Rainy Evening",
        "maker": {"username": "kule_kahve", "name": "Kule Kahve", "picture": None},
        "visibility": "public",
        "song_count": 5,
        "length_ms": 300_000,
        "covers": [
            {
                "id": str(song.public_id),
                "genre": "folk",
                "valence": song.valence,
                "texture": -0.6,
                "energy": -0.3,
            }
            for song in songs[1:5]
        ],
        "is_mine": False,
        "is_saved": True,
    }
    assert (for_owner.is_mine, for_owner.is_saved) == (True, False)
    assert (for_owner.song_count, for_owner.length_ms) == (6, 360_000)
    assert [cover.valence for cover in for_owner.covers] == [0, 0.1, 0.2, 0.3]
    assert (for_nobody.is_mine, for_nobody.is_saved) == (False, False)


def test_a_playlist_without_songs_has_a_card(user: User) -> None:
    empty = add_playlist(user, title="Empty")
    full = add_playlist(user, add_ready_song(user), title="Full")

    first, second = make_cards(user, empty, full)

    assert (first.title, first.song_count, first.length_ms, first.covers) == ("Empty", 0, 0, [])
    assert (second.title, second.song_count, len(second.covers)) == ("Full", 1, 1)


@pytest.mark.usefixtures("empty_database")
def test_many_playlists_need_no_more_queries_than_one() -> None:
    playlists = []

    for _ in range(5):
        maker = add_user()
        playlists.append(add_playlist(maker, add_ready_song(maker), visibility="public"))

    viewer = add_user()
    counts: list[int] = []

    for shown in (playlists[:1], playlists):
        with count_queries() as queries:
            make_cards(viewer, *shown)

        counts.append(len(queries))

    assert counts[0] == counts[1]


def test_a_song_that_the_viewer_may_not_see_shows_only_its_place(
    user: User, other_user: User
) -> None:
    secret = add_ready_song(user, title="Secret")
    shared = add_ready_song(user, title="Shared", visibility="public")
    playlist = add_playlist(user, secret, shared, visibility="public")

    for viewer in (other_user, None):
        details = make_details(viewer, playlist)
        first, second = details.entries

        assert (first.song_id, first.song) == (secret.public_id, None)
        assert second.song is not None
        assert (second.song_id, second.song.title) == (shared.public_id, "Shared")
        assert "Secret" not in details.model_dump_json()

    assert [entry.song is None for entry in make_details(user, playlist).entries] == [False, False]


def test_a_copy_names_the_first_maker_until_that_person_is_blocked(
    user: User, other_user: User
) -> None:
    copy = add_playlist(user, first_maker_id=other_user.id)

    first_maker = make_details(user, copy).first_maker

    assert first_maker is not None
    assert first_maker.name == "Deniz Kaya"

    change_user(other_user, block_reason="Spam")

    assert make_details(user, copy).first_maker is None
