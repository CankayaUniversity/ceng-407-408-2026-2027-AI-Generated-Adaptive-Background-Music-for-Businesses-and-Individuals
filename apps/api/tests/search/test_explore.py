from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.player.models import Play
from app.playlists.models import PlaylistSave
from app.songs.models import Like, Song
from app.users.models import Follow, User
from tests.playlists.samples import add_playlist
from tests.samples import add_ready_song, add_user, change_user, save, sign_in

EXPLORE = "/api/explore"
TOO_LONG_AGO = datetime.now(UTC) - timedelta(days=31)


def list_songs(client: TestClient, genre: str | None = None) -> list[str]:
    answer = client.get(EXPLORE, params={} if genre is None else {"genre": genre})

    return [song["title"] for song in answer.json()["songs"]]


def list_people(client: TestClient) -> list[str]:
    return [person["name"] for person in client.get(EXPLORE).json()["people"]]


def list_playlists(client: TestClient) -> list[str]:
    return [playlist["title"] for playlist in client.get(EXPLORE).json()["playlists"]]


def play(listener: User, song: Song, times: int, **values: object) -> None:
    for _ in range(times):
        save(Play(user_id=listener.id, song_id=song.id, **values))


def test_the_people_of_the_last_month_make_a_song_popular(user: User, other_user: User) -> None:
    old, both, one, new = (
        add_ready_song(add_user(), title=title, visibility="public")
        for title in ("old", "both", "one", "new")
    )
    play(user, old, 5, played_at=TOO_LONG_AGO)
    save(Like(user_id=user.id, song_id=old.id, created_at=TOO_LONG_AGO))
    play(user, both, 1)
    save(Like(user_id=other_user.id, song_id=both.id))
    play(user, one, 5)

    assert list_songs(sign_in(user)) == ["both", "one", "new", "old"]
    assert new.id > old.id


def test_a_newer_song_wins_a_tie(user: User) -> None:
    for title in ("first", "second"):
        play(user, add_ready_song(add_user(), title=title, visibility="public"), 1)

    assert list_songs(sign_in(user)) == ["second", "first"]


def test_a_genre_shows_only_its_songs(user: User) -> None:
    add_ready_song(user, title="jazz", genre="jazz", visibility="public")
    add_ready_song(user, title="folk", genre="folk", visibility="public")
    viewer = sign_in(user)

    assert list_songs(viewer, "jazz") == ["jazz"]
    assert list_songs(viewer, "rock") == []
    assert viewer.get(EXPLORE, params={"genre": "noise"}).status_code == 422


def test_one_maker_does_not_fill_the_front_of_explore(user: User, other_user: User) -> None:
    for number in range(5):
        song = add_ready_song(user, title=f"popular {number}", visibility="public")
        play(other_user, song, 1)

    add_ready_song(other_user, title="quiet", visibility="public")

    assert list_songs(sign_in(other_user)) == [
        *("popular 4", "popular 3", "popular 2"),
        "quiet",
        *("popular 1", "popular 0"),
    ]


def test_the_playlists_that_most_people_saved_come_first(user: User, other_user: User) -> None:
    song = add_ready_song(user, visibility="public")
    old, saved, _ = (
        add_playlist(user, song, title=title, visibility="public")
        for title in ("old", "saved", "new")
    )
    save(PlaylistSave(user_id=other_user.id, playlist_id=saved.id))
    save(PlaylistSave(user_id=other_user.id, playlist_id=old.id, created_at=TOO_LONG_AGO))

    assert list_playlists(sign_in(other_user)) == ["saved", "new", "old"]


def test_only_public_playlists_with_songs_for_everyone_are_in_explore(
    user: User, other_user: User
) -> None:
    public, private = (
        add_ready_song(user, visibility=visibility) for visibility in ("public", "private")
    )

    for visibility in ("private", "unlisted", "public"):
        add_playlist(user, public, title=visibility, visibility=visibility)

    add_playlist(user, title="empty", visibility="public")
    add_playlist(user, private, title="private songs", visibility="public")
    add_playlist(user, public, title="hidden", visibility="public", hidden_at=datetime.now(UTC))

    assert list_playlists(sign_in(user)) == ["public"]
    assert list_playlists(sign_in(other_user)) == ["public"]


def test_explore_shows_twenty_songs_and_twenty_people(user: User) -> None:
    for number in range(21):
        add_ready_song(add_user(name=f"Maker {number}"), visibility="public")

    viewer = sign_in(user)

    assert len(list_songs(viewer)) == 20
    assert len(list_people(viewer)) == 20


def test_songs_that_are_not_public_are_never_in_explore(user: User, other_user: User) -> None:
    for visibility in ("private", "unlisted", "public"):
        add_ready_song(user, title=visibility, visibility=visibility)

    add_ready_song(user, title="hidden", visibility="public", hidden_at=datetime.now(UTC))

    assert list_songs(sign_in(other_user)) == ["public"]
    assert list_songs(sign_in(user)) == ["public"]


def test_a_playlist_with_only_unlisted_songs_of_another_person_is_not_in_explore(
    user: User, other_user: User
) -> None:
    add_playlist(other_user, add_ready_song(user, visibility="unlisted"), visibility="public")

    assert sign_in(user).get(EXPLORE).json()["playlists"] == []


def test_only_people_with_public_songs_are_in_explore(user: User, other_user: User) -> None:
    add_ready_song(user, visibility="private")
    add_ready_song(user, visibility="unlisted")
    add_ready_song(user, visibility="public", hidden_at=datetime.now(UTC))
    add_ready_song(other_user, visibility="public")

    assert list_people(sign_in(user)) == ["Deniz Kaya"]


def test_the_person_with_the_most_followers_comes_first(user: User, other_user: User) -> None:
    for maker in (user, other_user):
        add_ready_song(maker, visibility="public")

    save(Follow(follower_id=other_user.id, followed_id=user.id))

    people = sign_in(other_user).get(EXPLORE).json()["people"]

    assert [(person["name"], person["is_me"], person["is_followed"]) for person in people] == [
        ("Kule Kahve", False, True),
        ("Deniz Kaya", True, False),
    ]


def test_a_blocked_person_is_not_in_explore(user: User, other_user: User) -> None:
    add_ready_song(user, visibility="public")
    change_user(user, block_reason="Spam")
    viewer = sign_in(other_user)

    assert viewer.get(EXPLORE).json() == {"songs": [], "playlists": [], "people": []}


def test_a_visitor_cannot_explore(client: TestClient) -> None:
    assert client.get(EXPLORE).status_code == 401
