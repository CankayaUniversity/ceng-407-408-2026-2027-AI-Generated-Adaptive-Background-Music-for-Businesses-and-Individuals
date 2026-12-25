import json
from collections.abc import Callable, Iterator

import pytest
from fastapi import Request
from fastapi.testclient import TestClient

from app.core.api import Api
from app.core.body import MOST_BODY_BYTES

api = Api()


@api.get("/songs/{song_id}")
def read_song(song_id: int) -> None:
    del song_id


@api.post("/words")
async def count_bytes(request: Request) -> int:
    return len(await request.body())


@api.post("/photos", max_body_size=2 * MOST_BODY_BYTES)
async def count_bytes_of_a_photo(request: Request) -> int:
    return len(await request.body())


schema = api.openapi()


def test_the_schema_has_only_our_own_error_shape() -> None:
    assert set(schema["components"]["schemas"]) == {"ErrorAnswer"}


def test_an_operation_has_the_name_of_its_function() -> None:
    assert '"operationId": "read_song"' in json.dumps(schema)


def test_a_slash_at_the_end_never_shows_the_internal_address() -> None:
    response = TestClient(api).get("/songs/1/", follow_redirects=False)

    assert response.status_code == 404
    assert "Location" not in response.headers


def send_in_parts(size: int) -> Iterator[bytes]:
    yield bytes(size - 1)
    yield bytes(1)


@pytest.mark.parametrize("make_body", [bytes, send_in_parts], ids=["whole", "in parts"])
@pytest.mark.parametrize(
    ("path", "most"), [("/words", MOST_BODY_BYTES), ("/photos", 2 * MOST_BODY_BYTES)]
)
def test_a_body_has_a_limit_that_a_route_can_raise(
    path: str, most: int, make_body: Callable[[int], bytes | Iterator[bytes]]
) -> None:
    client = TestClient(api)

    assert client.post(path, content=make_body(most)).json() == most

    too_large = client.post(path, content=make_body(most + 1))

    assert too_large.status_code == 413
    assert too_large.json()["code"] == "too_large"


def test_a_large_body_that_no_route_reads_gets_the_same_answer() -> None:
    answer = TestClient(api).request("GET", "/songs/1", content=bytes(MOST_BODY_BYTES + 1))

    assert answer.status_code == 413
    assert answer.json()["code"] == "too_large"
