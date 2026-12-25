import pytest

from app.songs.schemas import Genre
from app.suggestions.genres import RELATED_GENRES, find_related_genres


@pytest.mark.parametrize("genre", Genre)
def test_each_genre_has_related_genres_that_know_it(genre: Genre) -> None:
    related_genres = find_related_genres(genre)

    assert related_genres
    assert genre not in related_genres
    assert all(genre in find_related_genres(other) for other in related_genres)


def test_each_pair_is_there_one_time() -> None:
    pairs = {frozenset(pair) for pair in RELATED_GENRES}

    assert len(pairs) == len(RELATED_GENRES)
    assert {len(pair) for pair in pairs} == {2}


def test_no_genre_has_no_related_genres() -> None:
    assert find_related_genres(None) == []
