import json

from fastapi.testclient import TestClient

from app.core.api import Api

api = Api()


@api.get("/songs/{song_id}")
def read_song(song_id: int) -> None:
    del song_id


schema = api.openapi()


def test_the_schema_has_only_our_own_error_shape() -> None:
    assert set(schema["components"]["schemas"]) == {"ErrorAnswer"}


def test_an_operation_has_the_name_of_its_function() -> None:
    assert '"operationId": "read_song"' in json.dumps(schema)


def test_a_slash_at_the_end_never_shows_the_internal_address() -> None:
    response = TestClient(api).get("/songs/1/", follow_redirects=False)

    assert response.status_code == 404
    assert "Location" not in response.headers
