import pytest
from fastapi import Response
from fastapi.testclient import TestClient

from app.core.api import Api

api = Api()


@api.get("/song")
def read_song() -> None:
    pass


@api.get("/cover")
def read_cover(response: Response) -> None:
    response.headers["Cache-Control"] = "private, no-cache"
    response.headers["Content-Security-Policy"] = "default-src 'self'"


@api.get("/broken")
def break_down() -> None:
    raise RuntimeError


client = TestClient(api, raise_server_exceptions=False)


@pytest.mark.parametrize(("path", "status"), [("/song", 200), ("/nowhere", 404), ("/broken", 500)])
def test_each_answer_has_the_security_headers(path: str, status: int) -> None:
    response = client.get(path)

    assert response.status_code == status
    assert response.headers["Content-Security-Policy"] == (
        "default-src 'none'; frame-ancestors 'none'"
    )
    assert response.headers["Permissions-Policy"] == "camera=(self), geolocation=(), microphone=()"
    assert response.headers["Referrer-Policy"] == "strict-origin-when-cross-origin"
    assert response.headers["Strict-Transport-Security"] == "max-age=31536000"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["Cache-Control"] == "no-store"


def test_a_route_can_choose_its_own_rules() -> None:
    headers = client.get("/cover").headers

    assert headers.get_list("Cache-Control") == ["private, no-cache"]
    assert headers.get_list("Content-Security-Policy") == ["default-src 'self'"]
    assert headers["X-Content-Type-Options"] == "nosniff"
