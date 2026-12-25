from collections.abc import Callable
from datetime import timedelta

import pytest
from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute, iter_route_contexts
from fastapi.testclient import TestClient
from starlette.staticfiles import StaticFiles

from app.auth.access import SignedIn, visitor
from app.core.access import AccessRule, MissingClientError, public
from app.core.api import Api
from app.core.database import DatabaseSession
from app.core.errors import NotFound
from app.core.limits import Limit
from app.main import app

ONE_ATTEMPT = Limit(name="example", attempts=1, period=timedelta(minutes=1))


def count_access_rules(dependant: Dependant) -> int:
    return sum(
        isinstance(child.call, AccessRule) + count_access_rules(child)
        for child in dependant.dependencies
    )


def has_one_rule_that_runs_first(dependant: Dependant) -> bool:
    return count_access_rules(dependant) == 1 and isinstance(
        dependant.dependencies[0].call, AccessRule
    )


def find_routes_without_one_rule(api: FastAPI) -> list[str]:
    return [
        f"{context.path}"
        for context in iter_route_contexts(api.routes)
        if not isinstance(context.original_route, APIRoute)
        or not has_one_rule_that_runs_first(context.dependant)
    ]


def read_nothing() -> None:
    pass


def add_route_without_rule(api: FastAPI) -> None:
    api.get("/songs")(read_nothing)


def add_route_with_two_rules(api: FastAPI) -> None:
    rules = [Depends(public(ONE_ATTEMPT)), Depends(public(ONE_ATTEMPT))]

    api.get("/songs", dependencies=rules)(read_nothing)


def add_rule_after_another_dependency(api: FastAPI) -> None:
    dependencies = [Depends(read_nothing), Depends(public(ONE_ATTEMPT))]

    api.get("/songs", dependencies=dependencies)(read_nothing)


def add_user_after_the_session(api: FastAPI) -> None:
    @api.get("/songs")
    def read_songs(session: DatabaseSession, user: SignedIn) -> None:
        del session, user


def add_user_after_a_public_rule(api: FastAPI) -> None:
    @api.get("/songs", dependencies=[Depends(public(ONE_ATTEMPT))])
    def read_songs(user: SignedIn) -> None:
        del user


def add_mount(api: FastAPI) -> None:
    api.mount("/songs", StaticFiles(directory="."))


def add_websocket(api: FastAPI) -> None:
    api.websocket("/songs")(read_nothing)


@pytest.mark.parametrize(
    "add_wrong_route",
    [
        add_route_without_rule,
        add_route_with_two_rules,
        add_rule_after_another_dependency,
        add_user_after_the_session,
        add_user_after_a_public_rule,
        add_mount,
        add_websocket,
    ],
)
def test_the_check_finds_a_route_without_exactly_one_rule(
    add_wrong_route: Callable[[FastAPI], None],
) -> None:
    api = Api()

    add_wrong_route(api)

    assert len(find_routes_without_one_rule(api)) == 1


def test_the_check_accepts_a_rule_on_a_route_a_router_and_an_inclusion() -> None:
    api = Api()
    rule = Depends(public(ONE_ATTEMPT))

    on_router = APIRouter(prefix="/router", dependencies=[rule])
    on_router.get("/songs")(read_nothing)

    on_inclusion = APIRouter(prefix="/inclusion")
    on_inclusion.get("/songs")(read_nothing)

    @api.get("/me")
    def read_me(user: SignedIn, session: DatabaseSession) -> None:
        del user, session

    api.get("/songs", dependencies=[rule])(read_nothing)
    api.get("/visits", dependencies=[Depends(visitor(ONE_ATTEMPT))])(read_nothing)
    api.include_router(on_router)
    api.include_router(on_inclusion, dependencies=[rule])

    assert find_routes_without_one_rule(api) == []


def test_each_route_of_the_app_has_exactly_one_access_rule() -> None:
    assert app.dependency_overrides == {}
    assert find_routes_without_one_rule(app) == []


example = Api()


@example.get("/songs", dependencies=[Depends(public(ONE_ATTEMPT))])
def read_songs() -> None:
    raise NotFound


def ask_from(address: str) -> int:
    return TestClient(example, client=(address, 50000)).get("/songs").status_code


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize(
    ("first", "second"),
    [
        ("203.0.113.7", "203.0.113.7"),
        ("203.0.113.7", "::ffff:203.0.113.7"),
        ("2001:db8:1:2::1", "2001:db8:1:2:ffff:ffff:ffff:ffff"),
    ],
    ids=["the same address", "IPv4 inside IPv6", "the same IPv6 network"],
)
def test_one_person_shares_one_limit(first: str, second: str) -> None:
    assert ask_from(first) == 404
    assert ask_from(second) == 429


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize(
    ("first", "second"),
    [
        ("203.0.113.7", "203.0.113.8"),
        ("::ffff:203.0.113.7", "::ffff:203.0.113.8"),
        ("2001:db8:1:2::1", "2001:db8:1:3::1"),
    ],
    ids=["IPv4", "IPv4 inside IPv6", "IPv6 networks"],
)
def test_another_person_has_an_own_limit(first: str, second: str) -> None:
    assert ask_from(first) == 404
    assert ask_from(second) == 404


def test_a_text_that_is_not_an_address_is_wrong_input() -> None:
    assert ask_from("someone") == 422


def test_a_request_without_a_client_is_a_failure_of_the_server() -> None:
    with pytest.raises(MissingClientError):
        public(ONE_ATTEMPT)(Request({"type": "http"}))


@pytest.mark.usefixtures("empty_database")
def test_the_health_check_allows_sixty_attempts_in_a_minute(client: TestClient) -> None:
    answers = [client.get("/api/health") for _ in range(61)]

    assert [answer.status_code for answer in answers] == [200] * 60 + [429]
    assert 1 <= int(answers[-1].headers["Retry-After"]) <= 60
    assert answers[-1].json()["code"] == "too_many_attempts"
