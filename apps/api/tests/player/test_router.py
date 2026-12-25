from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.models import Attempt
from app.player.models import Play
from app.songs.models import Song
from app.users.models import User
from tests.samples import add_ready_song, change_user, save, sign_in


def play(client: TestClient, song: Song) -> int:
    return client.post("/api/plays", json={"song_id": str(song.public_id)}).status_code


def read_play_count(song: Song) -> int:
    with Session(engine) as session:
        return session.get_one(Song, song.id).play_count


def list_titles(client: TestClient) -> list[str]:
    return [play["song"]["title"] for play in client.get("/api/plays").json()["items"]]


def let_time_pass(time: timedelta) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(Attempt).values(ends_at=Attempt.ends_at - time))


def change_visibility(song: Song, visibility: str) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(Song).where(Song.id == song.id).values(visibility=visibility))


def test_a_play_counts_and_is_in_the_history(user: User, other_user: User) -> None:
    song = add_ready_song(other_user, visibility="unlisted")
    client = sign_in(user)

    assert play(client, song) == 204

    [shown] = client.get("/api/plays").json()["items"]

    assert set(shown) == {"id", "played_at", "song"}
    assert shown["song"]["id"] == str(song.public_id)
    assert shown["song"]["maker"]["name"] == "Deniz Kaya"
    assert read_play_count(song) == 1


def test_a_play_without_a_history_only_counts(user: User) -> None:
    song = add_ready_song(user)
    change_user(user, keeps_history=False)
    client = sign_in(user)

    assert play(client, song) == 204
    assert read_play_count(song) == 1
    assert list_titles(client) == []


@pytest.mark.parametrize("keeps_history", [True, False])
def test_the_same_song_counts_one_time_in_thirty_seconds(
    user: User, *, keeps_history: bool
) -> None:
    song = add_ready_song(user)
    change_user(user, keeps_history=keeps_history)
    client = sign_in(user)

    assert [play(client, song) for _ in range(2)] == [204, 204]

    let_time_pass(timedelta(seconds=29))
    play(client, song)

    assert read_play_count(song) == 1

    let_time_pass(timedelta(seconds=1))
    play(client, song)

    assert read_play_count(song) == 2
    assert len(list_titles(client)) == (2 if keeps_history else 0)


def test_two_requests_at_the_same_time_count_one_time(user: User) -> None:
    song = add_ready_song(user)
    clients = [sign_in(user) for _ in range(4)]

    with ThreadPoolExecutor() as pool:
        answers = list(pool.map(lambda client: play(client, song), clients))

    assert answers == [204] * 4
    assert read_play_count(song) == 1


def test_other_songs_and_other_people_count_at_the_same_time(user: User, other_user: User) -> None:
    first, second = (add_ready_song(user, visibility="public") for _ in range(2))

    play(sign_in(user), first)
    play(sign_in(user), second)
    play(sign_in(other_user), first)

    assert (read_play_count(first), read_play_count(second)) == (2, 1)


def test_a_song_that_the_person_may_not_hear_does_not_count(user: User, other_user: User) -> None:
    song = add_ready_song(other_user)
    client = sign_in(user)

    assert play(client, song) == 404
    assert client.post("/api/plays", json={"song_id": str(uuid4())}).status_code == 404
    assert read_play_count(song) == 0
    assert list_titles(client) == []


def test_the_newest_play_comes_first_and_only_for_its_person(user: User, other_user: User) -> None:
    client = sign_in(user)

    for title in ("First", "Second", "Third"):
        play(client, add_ready_song(user, title=title))

    play(sign_in(other_user), add_ready_song(other_user, title="Other"))

    assert list_titles(client) == ["Third", "Second", "First"]


def test_a_song_that_became_private_leaves_the_history(user: User, other_user: User) -> None:
    song = add_ready_song(other_user, title="Secret", visibility="public")
    client = sign_in(user)
    play(client, song)

    change_visibility(song, "private")

    assert "Secret" not in client.get("/api/plays").text

    change_visibility(song, "public")

    assert list_titles(client) == ["Secret"]


def test_a_long_history_comes_in_pages(user: User) -> None:
    song = add_ready_song(user)

    for _ in range(51):
        save(Play(user_id=user.id, song_id=song.id))

    client = sign_in(user)
    first = client.get("/api/plays").json()
    second = client.get("/api/plays", params={"cursor": first["next"]}).json()

    assert (len(first["items"]), len(second["items"]), second["next"]) == (50, 1, None)


def test_a_person_clears_only_the_own_history_and_keeps_the_counts(
    user: User, other_user: User
) -> None:
    song = add_ready_song(user, visibility="public")
    client, other_client = sign_in(user), sign_in(other_user)
    play(client, song)
    play(other_client, song)

    assert client.delete("/api/plays").status_code == 204

    assert list_titles(client) == []
    assert len(list_titles(other_client)) == 1
    assert read_play_count(song) == 2


@pytest.mark.parametrize("method", ["GET", "POST", "DELETE"])
@pytest.mark.usefixtures("empty_database")
def test_a_visitor_has_no_history(method: str, client: TestClient) -> None:
    assert client.request(method, "/api/plays").status_code == 401
