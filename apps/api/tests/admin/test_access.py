import pytest
from fastapi.routing import APIRoute, iter_route_contexts

from app.auth.access import admin, moderator, signed_in
from app.main import app
from app.users.models import User
from tests.samples import sign_in, visit

ADMIN_PAGES = ["accounts", "audit", "budget", "dashboard", "providers", "work"]


def find_rules(prefix: str) -> dict[str, object]:
    return {
        context.original_route.name: context.dependant.dependencies[0].call
        for context in iter_route_contexts(app.routes)
        if isinstance(context.original_route, APIRoute) and str(context.path).startswith(prefix)
    }


def test_each_route_of_the_admin_area_is_only_for_admins() -> None:
    rules = find_rules("/api/admin")

    assert len(rules) >= 21
    assert set(rules.values()) == {admin}


def test_everyone_sends_a_report_but_only_moderators_read_and_decide() -> None:
    assert find_rules("/api/reports") == {
        "send_report": signed_in,
        "list_reports": moderator,
        "decide_report": moderator,
    }


@pytest.mark.parametrize("page", ADMIN_PAGES)
def test_other_people_cannot_open_the_admin_area(user: User, moderator: User, page: str) -> None:
    address = f"/api/admin/{page}"

    assert visit().get(address).status_code == 401
    assert sign_in(user).get(address).status_code == 403
    assert sign_in(moderator).get(address).status_code == 403
