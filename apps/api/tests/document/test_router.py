import base64
import re
from hashlib import sha256
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app import development, main
from tests.samples import visit
from tests.test_access import find_routes_without_one_rule

PAGE = "/api/docs"
SCHEMA = "/api/docs/schema.json"

pytestmark = pytest.mark.usefixtures("empty_database")


@pytest.fixture
def team() -> TestClient:
    return visit(api=development.app)


@pytest.fixture
def schema(team: TestClient) -> dict[str, Any]:
    answer: dict[str, Any] = team.get(SCHEMA).json()

    return answer


def list_operations(schema: dict[str, Any]) -> dict[tuple[str, str], dict[str, Any]]:
    return {
        (method, path): operation
        for path, operations in schema["paths"].items()
        for method, operation in operations.items()
    }


@pytest.mark.parametrize("path", [PAGE, SCHEMA])
def test_production_has_no_document(client: TestClient, team: TestClient, path: str) -> None:
    assert client.get(path).status_code == 404
    assert client.get(path).json()["code"] == "not_found"
    assert team.get(path).status_code == 200


def test_development_adds_only_the_document(team: TestClient) -> None:
    assert find_routes_without_one_rule(development.app) == []
    assert development.app.openapi()["paths"] == main.app.openapi()["paths"]
    assert PAGE not in str(main.app.openapi())
    assert team.get("/api/health").json() == {"status": "ok"}
    assert team.get("/api/users/me").status_code == 401


def test_each_route_has_a_group_a_title_a_rule_and_its_errors(schema: dict[str, Any]) -> None:
    operations = list_operations(schema)

    assert operations.keys() == list_operations(main.app.openapi()).keys()

    for operation in operations.values():
        [group] = operation["tags"]

        assert group
        assert operation["summary"]
        assert operation["x-access"]
        assert {"status": 500, "code": "unexpected"} in operation["x-errors"]


def test_the_notes_of_a_route_come_from_the_code(schema: dict[str, Any]) -> None:
    decision = list_operations(schema)["post", "/api/reports/{report_id}/decision"]

    assert (decision["tags"], decision["summary"]) == (["reports"], "Decide report")
    assert decision["x-access"] == "Only admin or moderator"
    assert decision["x-errors"] == [
        {"status": 401, "code": "not_signed_in"},
        {"status": 403, "code": "blocked"},
        {"status": 403, "code": "not_allowed"},
        {"status": 403, "code": "other_origin"},
        {"status": 404, "code": "not_found"},
        {"status": 409, "code": "already_decided"},
        {"status": 409, "code": "nothing_to_hide"},
        {"status": 409, "code": "nothing_to_show"},
        {"status": 413, "code": "too_large"},
        {"status": 422, "code": "wrong_input"},
        {"status": 500, "code": "unexpected"},
    ]


def test_a_route_that_only_reads_has_no_errors_of_a_change(schema: dict[str, Any]) -> None:
    errors = list_operations(schema)["get", "/api/users/me"]["x-errors"]

    assert [error["code"] for error in errors] == ["not_signed_in", "blocked", "unexpected"]


@pytest.mark.parametrize(
    ("method", "path", "access"),
    [
        ("get", "/api/health", "Everyone, 60 in 1 min"),
        ("get", "/api/users/me", "Signed in"),
        ("get", "/api/admin/budget", "Only admin"),
    ],
)
def test_the_access_rule_is_shown(
    schema: dict[str, Any], method: str, path: str, access: str
) -> None:
    assert list_operations(schema)[method, path]["x-access"] == access


def test_the_page_shows_each_route_and_each_shape(team: TestClient, schema: dict[str, Any]) -> None:
    page = team.get(PAGE)

    assert page.headers["Content-Type"] == "text/html; charset=utf-8"

    for operation in list_operations(schema).values():
        assert f'<details id="{operation["operationId"]}">' in page.text
        assert operation["summary"] in page.text

    for name in schema["components"]["schemas"]:
        assert f'<section id="{name}">' in page.text


def test_the_page_loads_nothing_and_allows_only_its_own_style(team: TestClient) -> None:
    page = team.get(PAGE)
    [style] = re.findall(r"<style>(.*?)</style>", page.text, re.DOTALL)
    style_hash = base64.b64encode(sha256(style.encode()).digest()).decode()

    assert page.headers["Content-Security-Policy"] == (
        f"default-src 'none'; style-src 'sha256-{style_hash}'; frame-ancestors 'none'"
    )
    assert re.findall(r"<(?:script|link|img|iframe)|src=|url\(|https?:", page.text) == []
