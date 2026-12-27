import json

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.language import TEXTS, Language
from app.songs.schemas import Genre
from app.users.models import User, UserStyle
from app.users.styles import ARTISTS, SOUNDS, find_genres, find_style_words
from app.users.usernames import write_in_latin_letters
from tests.samples import change_user, sign_in

ARTIST_NAMES = {
    "Tarkan",
    "Sezen Aksu",
    "Ajda Pekkan",
    "Sertab Erener",
    "Kenan Doğulu",
    "Mabel Matiz",
    "Hadise",
    "Murat Boz",
    "Edis",
    "Simge",
    "Zeynep Bast\N{LATIN SMALL LETTER DOTLESS I}k",
    "Melike Şahin",
}


def simplify(text: str) -> str:
    return write_in_latin_letters(text)


def test_the_list_has_each_genre_and_the_twelve_artists() -> None:
    assert {artist.name for artist in ARTISTS.values()} == ARTIST_NAMES
    assert set(SOUNDS) == {genre.value for genre in Genre} | set(ARTISTS)
    assert len(SOUNDS) == len(Genre) + len(ARTISTS)


@pytest.mark.parametrize("language", Language)
def test_each_genre_has_a_name(language: Language) -> None:
    assert set(TEXTS[language]["genres"]) == set(Genre)


@pytest.mark.parametrize("slug", ARTISTS)
def test_the_words_for_an_artist_have_a_tempo(slug: str) -> None:
    assert " BPM, " in SOUNDS[slug].words


def test_a_genre_leaves_the_sound_to_the_recipes() -> None:
    assert find_style_words(["bossa_nova", "jazz"]) == ["bossa nova", "jazz"]


def test_the_words_for_a_model_never_have_the_name_of_an_artist(user: User) -> None:
    answer = sign_in(user).patch("/api/users/me", json={"favourite_styles": list(ARTISTS)})
    slugs = answer.json()["favourite_styles"]

    assert set(slugs) == set(ARTISTS)

    sent_words = json.dumps([*find_style_words(slugs), *find_genres(slugs)])
    words = set(simplify(sent_words).replace(",", " ").replace('"', " ").split())

    parts_of_names = {part for name in ARTIST_NAMES for part in simplify(name).split()}

    assert words & parts_of_names == set()
    assert not [slug for slug in ARTISTS if slug in sent_words]


def test_styles_with_the_same_genre_give_it_one_time() -> None:
    assert find_genres(["tarkan", "pop", "jazz"]) == [Genre.POP, Genre.JAZZ]


def test_a_person_sees_the_styles_in_the_own_language(user: User) -> None:
    client = sign_in(user)

    styles = client.get("/api/styles").json()

    assert {"slug": "jazz", "name": "Jazz", "kind": "genre"} in styles
    assert {"slug": "tarkan", "name": "Tarkan", "kind": "artist"} in styles
    assert "BPM" not in json.dumps(styles)

    change_user(user, language="tr")

    assert {"slug": "jazz", "name": "Caz", "kind": "genre"} in client.get("/api/styles").json()


def test_a_visitor_sees_no_styles(client: TestClient) -> None:
    assert client.get("/api/styles").status_code == 401


def test_the_chosen_styles_replace_the_old_ones(user: User) -> None:
    client = sign_in(user)

    for slugs in (["jazz", "tarkan", "jazz"], ["tarkan", "folk"], []):
        answer = client.patch("/api/users/me", json={"favourite_styles": slugs})

        assert answer.json()["favourite_styles"] == sorted(set(slugs))

    with Session(engine) as session:
        assert session.scalars(sa.select(UserStyle)).all() == []
