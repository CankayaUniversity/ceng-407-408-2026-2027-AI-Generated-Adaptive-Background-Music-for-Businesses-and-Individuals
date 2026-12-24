import pytest
from fastapi.testclient import TestClient


def test_health_check_reaches_the_database(client: TestClient) -> None:
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_api_documentation_is_hidden(client: TestClient, path: str) -> None:
    assert client.get(path).status_code == 404
