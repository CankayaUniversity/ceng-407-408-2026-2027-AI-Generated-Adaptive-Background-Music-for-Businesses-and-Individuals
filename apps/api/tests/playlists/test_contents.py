from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.playlists.models import PlaylistSong
from app.playlists.schemas import MOST_SONGS
from app.songs.models import Song
from app.users.models import User
from tests.playlists.samples import add_playlist, find_address, list_songs, write_ids
from tests.samples import add_ready_song, count_waiting_connections, sign_in, wait_until


def add_songs(user: User, *titles: str) -> list[Song]:
    return [add_ready_song(user, title=title) for title in titles]


def test_new_songs_come_at_the_end_and_known_songs_stay(user: User) -> None:
    first, second, third, fourth = add_songs(user, "First", "Second", "Third", "Fourth")
    playlist = add_playlist(user, first, second)

    response = sign_in(user).post(
        f"{find_address(playlist)}/songs", json=write_ids(fourth, first, third, fourth)
    )

    assert response.status_code == 200
    assert response.json() == {"added": 2, "already_there": 1}
    assert list_songs(playlist) == ["First", "Second", "Fourth", "Third"]


def test_a_song_that_the_person_may_not_see_is_not_added(user: User, other_user: User) -> None:
    [own] = add_songs(user, "Own")
    [secret] = add_songs(other_user, "Secret")
    playlist = add_playlist(user)
    client = sign_in(user)
    address = f"{find_address(playlist)}/songs"

    for body in (write_ids(own, secret), {"song_ids": [str(uuid4())]}):
        assert client.post(address, json=body).status_code == 404
        assert client.put(address, json=body).status_code == 404

    assert list_songs(playlist) == []


def test_the_new_order_moves_removes_and_brings_back(user: User) -> None:
    first, second, third = add_songs(user, "First", "Second", "Third")
    playlist = add_playlist(user, first, second, third)
    client = sign_in(user)
    address = f"{find_address(playlist)}/songs"

    moved = client.put(address, json=write_ids(third, first, second))

    assert [entry["song"]["title"] for entry in moved.json()["entries"]] == [
        "Third",
        "First",
        "Second",
    ]

    client.put(address, json=write_ids(third, second))

    assert list_songs(playlist) == ["Third", "Second"]

    client.put(address, json=write_ids(third, first, second))

    assert list_songs(playlist) == ["Third", "First", "Second"]
    assert client.put(address, json={"song_ids": []}).json()["entries"] == []


def test_a_song_in_the_playlist_stays_after_it_became_private(user: User, other_user: User) -> None:
    [own] = add_songs(user, "Own")
    [secret] = add_songs(other_user, "Secret")
    playlist = add_playlist(user, own, secret)

    response = sign_in(user).put(f"{find_address(playlist)}/songs", json=write_ids(secret, own))

    assert response.status_code == 200
    assert "Secret" not in response.text
    assert list_songs(playlist) == ["Secret", "Own"]


def fill_playlist(user: User, number_of_songs: int) -> tuple[Song, dict[str, list[str]]]:
    songs = [add_ready_song(user) for _ in range(number_of_songs)]

    return songs[0], write_ids(*songs)


def test_a_playlist_has_two_hundred_songs_at_most_in_one_answer(user: User) -> None:
    _, body = fill_playlist(user, MOST_SONGS)
    client = sign_in(user)

    details = client.post("/api/playlists", json={"title": "Full"} | body).json()
    address = f"/api/playlists/{details['id']}"

    refused = client.post(f"{address}/songs", json=write_ids(add_ready_song(user)))

    assert refused.status_code == 409
    assert refused.json()["code"] == "playlist_full"
    assert "200" in refused.json()["message"]
    assert len(client.get(address).json()["entries"]) == MOST_SONGS


def test_a_gap_after_a_deleted_song_can_be_filled(user: User) -> None:
    first, body = fill_playlist(user, MOST_SONGS)
    client = sign_in(user)
    details = client.post("/api/playlists", json={"title": "Full"} | body).json()

    with engine.begin() as connection:
        connection.execute(sa.delete(Song).where(Song.id == first.id))

    added = client.post(
        f"/api/playlists/{details['id']}/songs", json=write_ids(add_ready_song(user))
    )

    assert added.json() == {"added": 1, "already_there": 0}


def test_requests_at_the_same_time_lose_no_song(user: User) -> None:
    songs = add_songs(user, "First", "Second", "Third", "Fourth")
    playlist = add_playlist(user)
    clients = [sign_in(user) for _ in songs]
    address = f"{find_address(playlist)}/songs"

    with ThreadPoolExecutor() as pool:
        answers = list(
            pool.map(
                lambda client, song: client.post(address, json=write_ids(song)).status_code,
                clients,
                songs,
            )
        )

    with engine.connect() as connection:
        places = connection.scalars(sa.select(PlaylistSong.position)).all()

    assert answers == [200] * 4
    assert set(list_songs(playlist)) == {"First", "Second", "Third", "Fourth"}
    assert sorted(places) == [0, 1, 2, 3]


@pytest.mark.parametrize(("method", "path"), [("PUT", "/songs"), ("POST", "/copy"), ("PATCH", "")])
def test_the_songs_of_a_playlist_are_locked_in_the_order_of_their_ids(
    user: User, method: str, path: str
) -> None:
    first, second = add_songs(user, "First", "Second")
    playlist = add_playlist(user, second, first)
    address = f"{find_address(playlist)}{path}"
    share = {"visibility": "public", "shares_private_songs": True}
    body = share if method == "PATCH" else write_ids(second, first)
    client = sign_in(user)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            session.get_one(Song, first.id, with_for_update=True)
            answer = threads.submit(client.request, method, address, json=body)
            wait_until(lambda: count_waiting_connections() == 1)

            session.get_one(Song, second.id, with_for_update={"nowait": True})

        entries = answer.result(10).json()["entries"]

    assert [entry["song"]["title"] for entry in entries] == ["Second", "First"]
