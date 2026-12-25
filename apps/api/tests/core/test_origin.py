import pytest
from fastapi.testclient import TestClient

from app.core.api import Api

api = Api()


@api.get("/songs")
@api.post("/songs")
@api.delete("/songs")
def answer() -> str:
    return "done"


client = TestClient(api, headers={"Host": "music.example"})


@pytest.mark.parametrize(
    "headers",
    [
        {"Sec-Fetch-Site": "cross-site"},
        {"Sec-Fetch-Site": "same-site"},
        {"Sec-Fetch-Site": "something-new"},
        {"Sec-Fetch-Site": "cross-site", "Origin": "https://music.example"},
        {"Origin": "https://other.example"},
        {"Origin": "https://music.example:8443"},
        {"Origin": "https://music.example.other.example"},
        {"Origin": "http://api:8000"},
        {"Origin": "http://[::1"},
        {"Origin": "https://other.example", "X-Forwarded-Host": "other.example"},
        {"Origin": "null"},
        {"Origin": ""},
    ],
)
@pytest.mark.parametrize("method", ["POST", "DELETE"])
def test_another_page_cannot_change_data(method: str, headers: dict[str, str]) -> None:
    response = client.request(method, "/songs", headers=headers)

    assert response.status_code == 403
    assert response.json()["code"] == "other_origin"
    assert response.headers["X-Content-Type-Options"] == "nosniff"


@pytest.mark.parametrize(
    "headers",
    [
        {"Sec-Fetch-Site": "same-origin"},
        {"Sec-Fetch-Site": "none"},
        {"Sec-Fetch-Site": "same-origin", "Origin": "https://other.example"},
        {"Origin": "https://music.example"},
        {},
    ],
    ids=["own page", "address bar", "newer header wins", "older browser", "no browser"],
)
def test_the_app_and_a_program_can_change_data(headers: dict[str, str]) -> None:
    assert client.post("/songs", headers=headers).json() == "done"


def test_another_page_can_link_to_a_page_that_only_reads() -> None:
    headers = {"Sec-Fetch-Site": "cross-site", "Origin": "https://other.example"}

    assert client.get("/songs", headers=headers).json() == "done"
