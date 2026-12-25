import re

import pytest

from app.users.schemas import USERNAME_PATTERN
from app.users.usernames import make_username

TURKISH_LETTERS = "ÇĞİÖŞÜ çğ\N{LATIN SMALL LETTER DOTLESS I}iöşü"


@pytest.mark.parametrize(
    ("name", "number", "username"),
    [
        ("Kule Kahve", 1, "kule_kahve"),
        ("Kule Kahve", 2, "kule_kahve_2"),
        (TURKISH_LETTERS, 1, "cgiosu_cgiiosu"),
        ("  Café -- Déjà vu!  ", 1, "cafe_deja_vu"),
        ("Al", 1, "user_al"),
        ("音楽", 1, "user"),
        ("音楽", 12, "user_12"),
        ("a" * 50, 1, "a" * 30),
        ("a" * 50, 100, "a" * 26 + "_100"),
        ("a" * 27 + " bcd", 10, "a" * 27 + "_10"),
    ],
)
def test_a_name_becomes_a_username(name: str, number: int, username: str) -> None:
    assert make_username(name, number) == username
    assert re.fullmatch(USERNAME_PATTERN, username)
