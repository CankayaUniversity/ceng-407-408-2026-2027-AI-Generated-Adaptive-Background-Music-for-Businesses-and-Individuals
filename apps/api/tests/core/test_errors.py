import importlib
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from httpx2 import Response
from pydantic import BaseModel

from app.core.api import Api
from app.core.errors import AppError, NotFound, Unexpected, WrongInput
from app.core.language import TEXTS, Language

API_FOLDER = Path(__file__).parents[2]


class Song(BaseModel):
    title: str


api = Api()


@api.post("/songs")
def add_song(song: Song) -> None:
    del song


@api.get("/missing")
def read_missing_song() -> None:
    raise NotFound(headers={"Retry-After": "7"})


@api.get("/status/{status}")
def fail_with_status(status: int) -> None:
    raise HTTPException(status)


@api.get("/broken")
def break_down() -> None:
    raise RuntimeError


def ask(method: str, path: str, language: str, body: bytes = b"") -> Response:
    client = TestClient(api, raise_server_exceptions=False, cookies={"language": language})

    return client.request(method, path, content=body, headers={"Content-Type": "application/json"})


def read_text(language: Language, error: type[AppError]) -> str:
    return TEXTS[language]["errors"][error.code]


@pytest.mark.parametrize("language", Language)
@pytest.mark.parametrize(
    ("method", "path", "body", "error"),
    [
        ("GET", "/nowhere", b"", NotFound),
        ("DELETE", "/songs", b"", NotFound),
        ("GET", "/missing", b"", NotFound),
        ("POST", "/songs", b"{}", WrongInput),
        ("POST", "/songs", b"{", WrongInput),
        ("POST", "/songs", b'{"title": "\xc3"}', WrongInput),
        ("GET", "/broken", b"", Unexpected),
        ("GET", "/status/418", b"", Unexpected),
    ],
)
def test_each_error_has_one_shape_in_the_language_of_the_user(
    method: str, path: str, body: bytes, error: type[AppError], language: Language
) -> None:
    response = ask(method, path, language.value, body)

    assert response.status_code == error.status
    assert response.json() == {"code": error.code, "message": read_text(language, error)}


def test_an_unknown_language_gets_turkish() -> None:
    assert ask("GET", "/nowhere", "de").json()["message"] == read_text(Language.TURKISH, NotFound)


def test_the_headers_of_an_error_reach_the_user() -> None:
    assert ask("GET", "/missing", "en").headers["Retry-After"] == "7"


def test_an_answer_to_wrong_input_does_not_repeat_it() -> None:
    response = ask("POST", "/songs", "en", b'{"title": ["someone@example.com"]}')

    assert response.status_code == 422
    assert "someone" not in response.text


def find_app_errors(kind: type[AppError]) -> Iterator[type[AppError]]:
    for child in kind.__subclasses__():
        if child.__module__.startswith("app."):
            yield child

        yield from find_app_errors(child)


@pytest.mark.parametrize("language", Language)
def test_each_error_has_a_text_and_each_text_has_an_error(language: Language) -> None:
    for file in (API_FOLDER / "app").rglob("*.py"):
        importlib.import_module(".".join(file.relative_to(API_FOLDER).with_suffix("").parts))

    texts = TEXTS[language]["errors"]

    assert set(texts) == {error.code for error in find_app_errors(AppError)}
    assert all(text.strip() for text in texts.values())
