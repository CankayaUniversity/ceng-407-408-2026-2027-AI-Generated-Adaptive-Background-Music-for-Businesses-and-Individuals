import pytest
from fastapi import Request

from app.core.language import Language, find_language


@pytest.mark.parametrize(
    ("cookie", "language"),
    [
        (b"language=en", Language.ENGLISH),
        (b"language=tr", Language.TURKISH),
        (b"language=de", Language.TURKISH),
        (b"", Language.TURKISH),
    ],
)
def test_the_cookie_chooses_the_language(cookie: bytes, language: Language) -> None:
    request = Request({"type": "http", "headers": [(b"cookie", cookie)]})

    assert find_language(request) is language
