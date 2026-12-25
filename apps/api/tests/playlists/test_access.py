import pytest
from fastapi.testclient import TestClient

from app.users.models import User
from tests.playlists.samples import add_playlist, find_address, list_songs, read_details, write_ids
from tests.samples import add_ready_song, add_user, sign_in

CHANGES_OF_THE_OWNER = [
    ("PATCH", ""),
    ("DELETE", ""),
    ("POST", "/restore"),
    ("POST", "/songs"),
    ("PUT", "/songs"),
]
ACTIONS_OF_OTHERS = [("POST", "/copy"), ("PUT", "/save"), ("DELETE", "/save")]


def make_body(method: str, path: str) -> dict[str, object] | None:
    if path == "/songs":
        return {"song_ids": []}

    return {"title": "Stolen"} if method == "PATCH" else None


@pytest.mark.parametrize("visibility", ["private", "unlisted", "public"])
@pytest.mark.parametrize(("method", "path"), CHANGES_OF_THE_OWNER)
def test_only_the_owner_changes_a_playlist(
    method: str, path: str, visibility: str, user: User, moderator: User
) -> None:
    playlist = add_playlist(user, add_ready_song(user, title="First"), visibility=visibility)

    response = sign_in(moderator).request(
        method, f"{find_address(playlist)}{path}", json=make_body(method, path)
    )

    assert response.status_code == 404
    assert read_details(sign_in(user), playlist).title == "Rainy Evening"
    assert list_songs(playlist) == ["First"]


def test_an_unlisted_song_reaches_no_stranger_through_the_public_playlist_of_another_person(
    client: TestClient, user: User, other_user: User
) -> None:
    unlisted = add_ready_song(user, title="Only with the link", visibility="unlisted")
    public = add_ready_song(user, title="Public", visibility="public")
    original = add_playlist(user, unlisted, public, visibility="unlisted")
    curator, stranger = sign_in(other_user), sign_in(add_user(name="Ada Aksoy"))

    copied = curator.post(f"{find_address(original)}/copy").json()
    copy = f"/api/playlists/{copied['id']}"

    assert curator.patch(copy, json={"visibility": "unlisted"}).status_code == 200
    assert [entry["song"]["title"] for entry in client.get(copy).json()["entries"]] == [
        "Only with the link",
        "Public",
    ]

    assert curator.patch(copy, json={"visibility": "public"}).status_code == 200

    for viewer in (client, stranger):
        shown = viewer.get(copy)

        assert str(unlisted.public_id) not in shown.text
        assert shown.json()["song_count"] == len(shown.json()["entries"]) == 1

    for viewer in (curator, sign_in(user)):
        assert viewer.get(copy).json()["song_count"] == 2

    own_copy = stranger.post(f"{copy}/copy").json()

    assert [entry["song"]["title"] for entry in own_copy["entries"]] == ["Public"]


def test_a_person_shares_the_own_unlisted_song_with_a_public_playlist(
    client: TestClient, user: User
) -> None:
    song = add_ready_song(user, title="Mine", visibility="unlisted")
    playlist = add_playlist(user, song, visibility="public")

    assert client.get(find_address(playlist)).json()["song_count"] == 1


@pytest.mark.parametrize(("method", "path"), [("GET", ""), *ACTIONS_OF_OTHERS])
def test_a_private_playlist_does_not_exist_for_others(
    method: str, path: str, user: User, other_user: User
) -> None:
    playlist = add_playlist(user)

    response = sign_in(other_user).request(method, f"{find_address(playlist)}{path}")

    assert response.status_code == 404


@pytest.mark.parametrize(("method", "path"), [*CHANGES_OF_THE_OWNER, *ACTIONS_OF_OTHERS])
def test_a_visitor_changes_nothing(method: str, path: str, user: User, client: TestClient) -> None:
    playlist = add_playlist(user, visibility="public")

    response = client.request(
        method, f"{find_address(playlist)}{path}", json=make_body(method, path)
    )

    assert response.status_code == 401


def test_a_visitor_reads_a_shared_playlist_and_has_no_library(
    user: User, client: TestClient
) -> None:
    playlist = add_playlist(user, add_ready_song(user, title="Secret"), visibility="unlisted")

    response = client.get(find_address(playlist))

    assert response.status_code == 200
    assert "Secret" not in response.text
    assert client.get("/api/playlists").status_code == 401
    assert client.post("/api/playlists", json=write_ids()).status_code == 401
