import json
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from PIL import Image

from app.core.access import AccessRule
from app.core.api import Api
from app.core.errors import NotFound
from app.moods.photo import MAX_PHOTO_BYTES
from app.moods.router import create_mood_router

MOOD = {
    "valence": 0.4,
    "texture": -0.5,
    "energy": -0.3,
    "activity": "quiet",
    "summary": "A small warm room.",
    "tags": ["warm"],
}


class Everyone(AccessRule):
    def __call__(self) -> None:
        pass


class Nobody(AccessRule):
    def __call__(self) -> None:
        raise NotFound


class SampleModel:
    def __init__(self, answer: str) -> None:
        self.answer = answer
        self.requests: list[tuple[str, str]] = []

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        self.requests.append((instructions, photo_url))

        return self.answer


def make_photo() -> bytes:
    photo = BytesIO()
    Image.new("RGB", (8, 8)).save(photo, format="PNG")

    return photo.getvalue()


def send(
    photo: bytes, model: SampleModel, access: Everyone | Nobody, language: str = "en"
) -> Response:
    api = Api()
    api.include_router(create_mood_router(access, lambda: model))
    client = TestClient(api, cookies={"language": language})

    return client.post("/api/moods/analysis", content=photo)


@pytest.mark.parametrize(("language", "name"), [("en", "English"), ("tr", "Turkish")])
def test_a_photo_gets_a_mood_in_the_language_of_the_user(language: str, name: str) -> None:
    model = SampleModel(json.dumps(MOOD))

    response = send(make_photo(), model, Everyone(), language)

    assert response.json() == MOOD | {"level": "quiet", "new_results": []}
    assert f"in {name}." in model.requests[0][0]
    assert model.requests[0][1].startswith("data:image/jpeg;base64,")


@pytest.mark.parametrize(
    ("photo", "answer", "status", "code"),
    [
        (b"not a photo", "", 422, "unreadable_photo"),
        (bytes(MAX_PHOTO_BYTES + 1), "", 413, "photo_too_large"),
        (make_photo(), "no mood", 502, "unreadable_mood"),
    ],
    ids=["broken photo", "large photo", "wrong answer of the model"],
)
def test_a_failure_has_a_message(photo: bytes, answer: str, status: int, code: str) -> None:
    response = send(photo, SampleModel(answer), Everyone())

    assert response.status_code == status
    assert response.json()["code"] == code
    assert response.json()["message"]


def test_the_access_rule_stops_the_request_before_the_model() -> None:
    model = SampleModel(json.dumps(MOOD))

    response = send(make_photo(), model, Nobody())

    assert response.status_code == 404
    assert model.requests == []


@pytest.mark.parametrize(
    ("query", "level", "new_results"),
    [
        ("level=busy", "busy", ["quiet"]),
        ("level=busy&new_results=quiet&new_results=quiet", "quiet", []),
    ],
    ids=["a first new result", "a third equal result"],
)
def test_the_level_of_the_room_follows_the_earlier_results(
    query: str, level: str, new_results: list[str]
) -> None:
    api = Api()
    model = SampleModel(json.dumps(MOOD))
    api.include_router(create_mood_router(Everyone(), lambda: model))

    response = TestClient(api).post(f"/api/moods/analysis?{query}", content=make_photo())

    assert response.json()["level"] == level
    assert response.json()["new_results"] == new_results
