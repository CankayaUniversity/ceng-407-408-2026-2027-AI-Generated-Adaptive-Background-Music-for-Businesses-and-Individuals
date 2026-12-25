from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.playlists.models import Playlist
from app.songs.models import Song
from app.users.models import User
from tests.playlists.samples import (
    add_playlist,
    change_playlist,
    find_address,
    list_songs,
    read_details,
    write_ids,
)
from tests.samples import add_ready_song, sign_in


def read_visibility(row: Playlist | Song) -> str:
    table = Playlist if isinstance(row, Playlist) else Song

    with Session(engine) as session:
        return session.scalars(sa.select(table.visibility).where(table.id == row.id)).one()


def count_playlists() -> int:
    with Session(engine) as session:
        return session.scalars(sa.select(sa.func.count()).select_from(Playlist)).one()


def test_a_new_playlist_is_private_and_has_its_songs_in_order(user: User, other_user: User) -> None:
    own = add_ready_song(user, title="Own")
    other = add_ready_song(other_user, title="Other", visibility="unlisted")
    body = {"title": " Rainy Evening ", "description": "Slow"} | write_ids(other, own, other)

    response = sign_in(user).post("/api/playlists", json=body)
    details = response.json()

    assert response.status_code == 201
    assert (details["title"], details["description"]) == ("Rainy Evening", "Slow")
    assert (details["visibility"], details["is_mine"]) == ("private", True)
    assert [entry["song"]["title"] for entry in details["entries"]] == ["Other", "Own"]
    assert details["first_maker"] is None


def test_a_playlist_needs_only_a_title(user: User) -> None:
    response = sign_in(user).post("/api/playlists", json={"title": "Empty"})

    assert response.status_code == 201
    assert response.json()["entries"] == []


def test_a_playlist_never_starts_with_a_song_that_the_person_may_not_see(
    user: User, other_user: User
) -> None:
    secret = add_ready_song(other_user)
    body = {"title": "Mine"} | write_ids(add_ready_song(user), secret)

    assert sign_in(user).post("/api/playlists", json=body).status_code == 404
    assert count_playlists() == 0


@pytest.mark.parametrize(
    "body",
    [
        {"title": " "},
        {"title": "a" * 81},
        {"title": "Long", "description": "a" * 301},
        {"title": "Many", "song_ids": [str(uuid4())] * 201},
        {"title": "Public", "visibility": "public"},
    ],
)
def test_a_wrong_playlist_is_refused(body: dict[str, object], user: User) -> None:
    assert sign_in(user).post("/api/playlists", json=body).status_code == 422
    assert count_playlists() == 0


def test_a_change_leaves_all_other_values(user: User) -> None:
    playlist = add_playlist(user)
    client = sign_in(user)

    renamed = client.patch(find_address(playlist), json={"title": "New"}).json()

    assert (renamed["title"], renamed["description"]) == ("New", "Slow")
    assert renamed["visibility"] == "private"

    cleared = client.patch(find_address(playlist), json={"description": ""}).json()

    assert (cleared["title"], cleared["description"]) == ("New", "")


@pytest.mark.parametrize("visibility", ["public", "unlisted"])
def test_private_songs_are_shared_only_after_a_yes(visibility: str, user: User) -> None:
    private = add_ready_song(user)
    shared = add_ready_song(user, visibility="unlisted")
    outside = add_ready_song(user)
    playlist = add_playlist(user, private, shared)
    client = sign_in(user)
    change = {"visibility": visibility, "title": "Shared"}

    refused = client.patch(find_address(playlist), json=change)

    assert refused.status_code == 409
    assert refused.json()["code"] == "playlist_has_private_songs"
    assert read_details(client, playlist).title == "Rainy Evening"
    assert (read_visibility(playlist), read_visibility(private)) == ("private", "private")

    accepted = client.patch(find_address(playlist), json=change | {"shares_private_songs": True})

    assert accepted.status_code == 200
    assert accepted.json()["entries"][0]["song"]["visibility"] == visibility
    assert (read_visibility(playlist), read_visibility(private)) == (visibility, visibility)
    assert (read_visibility(shared), read_visibility(outside)) == ("unlisted", "private")


def test_a_private_song_of_another_person_stays_private(user: User, other_user: User) -> None:
    song = add_ready_song(other_user)
    playlist = add_playlist(user, song)
    client = sign_in(user)

    for shares in (False, True):
        change = {"visibility": "public", "shares_private_songs": shares}

        assert client.patch(find_address(playlist), json=change).status_code == 200

    assert (read_visibility(playlist), read_visibility(song)) == ("public", "private")


def test_a_shared_playlist_changes_its_title_with_a_private_song(user: User) -> None:
    playlist = add_playlist(user, add_ready_song(user), visibility="public")
    change = {"title": "New", "visibility": "public"}

    assert sign_in(user).patch(find_address(playlist), json=change).status_code == 200


def test_a_playlist_that_becomes_private_leaves_its_songs(user: User, other_user: User) -> None:
    song = add_ready_song(user, visibility="public")
    playlist = add_playlist(user, song, visibility="public")
    change = {"visibility": "private", "shares_private_songs": True}

    assert sign_in(user).patch(find_address(playlist), json=change).status_code == 200

    assert (read_visibility(playlist), read_visibility(song)) == ("private", "public")
    assert sign_in(other_user).get(find_address(playlist)).status_code == 404


def test_a_deleted_playlist_comes_back_complete(user: User) -> None:
    playlist = add_playlist(user, add_ready_song(user, title="First"))
    client = sign_in(user)

    assert client.delete(find_address(playlist)).status_code == 204
    assert client.get(find_address(playlist)).status_code == 404
    assert client.patch(find_address(playlist), json={"title": "New"}).status_code == 404
    assert client.get("/api/playlists").json()["items"] == []

    for _ in range(2):
        assert client.post(f"{find_address(playlist)}/restore").status_code == 204

    assert read_details(client, playlist).title == "Rainy Evening"
    assert list_songs(playlist) == ["First"]


def test_a_playlist_comes_back_only_within_a_day(user: User) -> None:
    playlist = add_playlist(user)
    client = sign_in(user)

    change_playlist(playlist, deleted_at=datetime.now(UTC) - timedelta(days=1))

    assert client.post(f"{find_address(playlist)}/restore").status_code == 404

    change_playlist(playlist, deleted_at=datetime.now(UTC) - timedelta(hours=23, minutes=59))

    assert client.post(f"{find_address(playlist)}/restore").status_code == 204
