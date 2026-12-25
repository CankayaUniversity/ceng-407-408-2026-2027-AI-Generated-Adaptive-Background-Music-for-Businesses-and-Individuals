from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient

from app.users.models import Follow, User
from tests.playlists.samples import add_playlist
from tests.samples import add_ready_song, add_user, change_user, save, sign_in

SEARCH = "/api/search"


def find_songs(client: TestClient, words: str) -> list[str]:
    results = client.get(SEARCH, params={"words": words}).json()

    return [song["title"] for song in results["songs"]]


def find_people(client: TestClient, words: str) -> list[str]:
    results = client.get(SEARCH, params={"words": words}).json()

    return [person["name"] for person in results["people"]]


def find_playlists(client: TestClient, words: str) -> list[str]:
    results = client.get(SEARCH, params={"words": words}).json()

    return [playlist["title"] for playlist in results["playlists"]]


@pytest.mark.parametrize(
    ("words", "title"),
    [
        ("isik", "Sabah Iş\N{LATIN SMALL LETTER DOTLESS I}k"),
        ("IŞIK", "sabah \N{LATIN SMALL LETTER DOTLESS I}ş\N{LATIN SMALL LETTER DOTLESS I}k"),
        ("\N{LATIN SMALL LETTER DOTLESS I}ş\N{LATIN SMALL LETTER DOTLESS I}k", "SABAH ISIK"),
        ("istanbul", "İstanbul"),
        ("İSTANBUL", "istanbul"),
        ("cig", "Çiğ Taneleri"),
        ("  Gölge  ", "golge"),
    ],
)
def test_a_title_is_found_with_another_spelling(words: str, title: str, user: User) -> None:
    add_ready_song(user, title=title)
    add_ready_song(user, title="Deniz")

    assert find_songs(sign_in(user), words) == [title]


@pytest.mark.parametrize(
    "words",
    ["bossa nova", "bossanova", "BOSSA", "yağmurlu akşam", "KEMAN", "Çiçek", "sule_cicek"],
)
def test_a_song_is_found_by_genre_tag_and_maker(words: str, other_user: User) -> None:
    maker = add_user(name="Şule Çiçek")
    add_ready_song(
        maker,
        title="Found",
        visibility="public",
        genre="bossa_nova",
        sound_tags=["Keman", "yağmurlu akşam"],
    )
    add_ready_song(other_user, title="Other")

    assert find_songs(sign_in(other_user), words) == ["Found"]


@pytest.mark.parametrize(
    ("words", "genre"), [("caz", "jazz"), ("Jazz", "jazz"), ("hip-hop", "hip_hop")]
)
def test_a_genre_is_found_by_its_name_in_both_languages(words: str, genre: str, user: User) -> None:
    add_ready_song(user, title="Found", genre=genre)
    add_ready_song(user, title="Other", genre="rock")

    assert find_songs(sign_in(user), words) == ["Found"]


def test_two_tags_are_not_one_text(user: User) -> None:
    add_ready_song(user, sound_tags=["warm", "piano"])

    assert find_songs(sign_in(user), "warm piano") == []


@pytest.mark.parametrize(
    ("words", "titles"),
    [("100%", ["100% Kahve"]), ("%", ["100% Kahve"]), ("a_b", ["a_b"]), ("_", ["a_b"])],
)
def test_a_wildcard_is_only_a_character(words: str, titles: list[str], user: User) -> None:
    change_user(user, username="kulekahve")

    for title in ("100% Kahve", "1000 Kahve", "a_b", "axb", "a\\b"):
        add_ready_song(user, title=title, genre="bossa_nova")

    assert find_songs(sign_in(user), words) == titles


def test_the_best_match_comes_first(user: User) -> None:
    for title in ("Dayan Rainbow", "Terrain", "A Rain", "Rainy Day", "Rain"):
        add_ready_song(user, title=title, play_count=0)

    add_ready_song(user, title="Calm", sound_tags=["rain"], play_count=900)
    add_ready_song(user, title="Rainy Evening", play_count=5)

    assert find_songs(sign_in(user), "rain") == [
        "Rain",
        "Rainy Evening",
        "Rainy Day",
        "A Rain",
        "Dayan Rainbow",
        "Terrain",
        "Calm",
    ]


def test_a_search_never_shows_private_and_unlisted_songs_of_other_people(
    user: User, other_user: User
) -> None:
    for visibility in ("private", "unlisted", "public"):
        add_ready_song(user, title=f"Rain {visibility}", visibility=visibility)

    add_ready_song(user, title="Rain hidden", visibility="public", hidden_at=datetime.now(UTC))

    assert find_songs(sign_in(other_user), "rain") == ["Rain public"]
    assert find_songs(sign_in(other_user), "kule") == ["Rain public"]
    assert set(find_songs(sign_in(user), "rain")) == {
        "Rain private",
        "Rain unlisted",
        "Rain public",
    }


def test_a_playlist_is_found_by_title_and_maker_with_the_best_title_first(
    user: User, other_user: User
) -> None:
    for title in ("Akşam Yağmuru", "Yağmurlu Akşam", "Yağmur", "Sabah"):
        add_playlist(user, title=title, visibility="public")

    searcher = sign_in(other_user)

    assert find_playlists(searcher, "YAGMUR") == ["Yağmur", "Yağmurlu Akşam", "Akşam Yağmuru"]
    assert find_playlists(searcher, "sabah") == ["Sabah"]
    assert len(find_playlists(searcher, "kule")) == 4
    assert find_playlists(searcher, "deniz") == []


def test_a_search_never_shows_private_and_unlisted_playlists_of_other_people(
    user: User, other_user: User
) -> None:
    for visibility in ("private", "unlisted", "public"):
        add_playlist(user, title=f"Rain {visibility}", visibility=visibility)

    now = datetime.now(UTC)
    add_playlist(user, title="Rain hidden", visibility="public", hidden_at=now)
    add_playlist(user, title="Rain deleted", visibility="public", deleted_at=now)

    assert find_playlists(sign_in(other_user), "rain") == ["Rain public"]
    assert find_playlists(sign_in(user), "rain") == ["Rain public", "Rain unlisted", "Rain private"]


def test_people_are_found_by_name_and_username(user: User, other_user: User) -> None:
    change_user(other_user, username="sahil_radyo")
    save(Follow(follower_id=user.id, followed_id=other_user.id))
    add_user(name="Irmak Denizci")
    add_user(name="Akdeniz Bar")
    searcher = sign_in(user)

    assert find_people(searcher, "DENİZ") == ["Deniz Kaya", "Irmak Denizci", "Akdeniz Bar"]
    assert find_people(searcher, "irmak") == ["Irmak Denizci"]
    assert find_people(searcher, "sahil_") == ["Deniz Kaya"]

    [person] = searcher.get(SEARCH, params={"words": "sahil"}).json()["people"]

    assert (person["is_me"], person["is_followed"]) == (False, True)
    assert set(person) == {"username", "name", "picture", "venue_type", "is_me", "is_followed"}


def test_nobody_is_found_by_the_email(user: User, other_user: User) -> None:
    searcher = sign_in(other_user)

    assert find_people(searcher, user.email) == []
    assert find_people(searcher, "example.com") == []


def test_a_blocked_person_is_not_found(user: User, other_user: User) -> None:
    add_ready_song(user, visibility="public")
    add_playlist(user, title="Kule", visibility="public")
    change_user(user, block_reason="Spam")
    searcher = sign_in(other_user)

    assert find_people(searcher, "kule") == []
    assert find_playlists(searcher, "kule") == []
    assert find_songs(searcher, "rain") == []


def test_a_search_shows_twenty_rows_of_each_kind(user: User) -> None:
    for number in range(21):
        add_ready_song(user, title=f"Rain {number}")
        add_user(name=f"Rain {number}")
        add_playlist(user, title=f"Rain {number}")

    searcher = sign_in(user)

    assert len(find_songs(searcher, "rain")) == 20
    assert len(find_people(searcher, "rain")) == 20
    assert len(find_playlists(searcher, "rain")) == 20


def test_a_mark_without_a_letter_finds_nothing(user: User) -> None:
    add_ready_song(user)

    answer = sign_in(user).get(SEARCH, params={"words": "\N{COMBINING DOT ABOVE}"})

    assert answer.status_code == 200
    assert answer.json() == {"songs": [], "playlists": [], "people": []}


@pytest.mark.parametrize("words", ["", "   ", "a" * 101, "rain\x00"])
def test_wrong_words_are_refused(words: str, user: User) -> None:
    assert sign_in(user).get(SEARCH, params={"words": words}).status_code == 422


def test_a_person_searches_sixty_times_in_a_minute(user: User, other_user: User) -> None:
    searcher = sign_in(user)

    codes = [searcher.get(SEARCH, params={"words": "rain"}).status_code for _ in range(61)]

    assert codes == [200] * 60 + [429]
    assert sign_in(user).get(SEARCH, params={"words": "rain"}).status_code == 429
    assert sign_in(other_user).get(SEARCH, params={"words": "rain"}).status_code == 200


def test_a_visitor_cannot_search(client: TestClient) -> None:
    assert client.get(SEARCH, params={"words": "rain"}).status_code == 401
