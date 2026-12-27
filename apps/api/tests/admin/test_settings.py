from decimal import Decimal

import pytest

from app.songs.models import Work, WorkKind, WorkResult
from app.users.models import User
from tests.admin.samples import find_actions
from tests.samples import change_user, save, sign_in

PROVIDERS = "/api/admin/providers"
BUDGET = "/api/admin/budget"
KEY = "example-key-1234"

TEXT = {
    "kind": "text",
    "service": "openai_format",
    "address": "https://models.example/v1",
    "model": "words-1",
    "extra_fields": {"thinking": {"type": "disabled"}},
}
PHOTO = TEXT | {"kind": "photo", "address": "https://api.models.example/v1"}
CLAUDE = {"kind": "text", "service": "anthropic", "model": "claude-1", "extra_fields": {}}
MUSIC = {"kind": "music", "service": "elevenlabs", "model": "music-1", "songs_at_once": 2}


@pytest.mark.parametrize(
    "settings", [TEXT, CLAUDE, MUSIC], ids=["the OpenAI format", "Claude", "music"]
)
def test_an_admin_saves_a_provider_and_never_reads_its_key(
    admin: User, settings: dict[str, object]
) -> None:
    client = sign_in(admin)

    assert client.put(PROVIDERS, json=settings | {"key": KEY}).status_code == 204

    response = client.get(PROVIDERS)
    [provider] = response.json()

    assert provider == {
        "settings": settings,
        "last_four": "1234",
        "changed_at": provider["changed_at"],
    }
    assert KEY not in response.text
    assert find_actions() == [(admin.username, "change_provider", settings["kind"])]


def test_a_refused_provider_leaves_no_entry(admin: User) -> None:
    client = sign_in(admin)

    assert client.put(PROVIDERS, json=TEXT).json()["code"] == "wrong_input"
    assert client.put(PROVIDERS, json=TEXT | {"kind": "covers"}).status_code == 422
    assert client.put(PROVIDERS, json=TEXT | {"service": "other"}).status_code == 422
    assert client.get(PROVIDERS).json() == []
    assert find_actions() == []


def allows_photos(user: User) -> bool:
    preferences = sign_in(user).get("/api/users/me").json()["preferences"]

    return preferences["allows_photos"] is True


@pytest.mark.parametrize(
    ("settings", "stays"),
    [
        (PHOTO | {"model": "pictures-2"}, True),
        (PHOTO | {"address": "https://other.models.example/v2"}, True),
        (PHOTO | {"address": "https://api.other.example/v1"}, False),
        (PHOTO | {"address": "http://localhost:8080/v1"}, True),
        (CLAUDE | {"kind": "photo"}, False),
        (CLAUDE, True),
        (MUSIC, True),
    ],
    ids=[
        "a new model",
        "a new address of the company",
        "a new company",
        "an own computer",
        "Claude",
        "Claude for text",
        "music",
    ],
)
def test_a_new_company_for_photos_needs_a_new_consent(
    admin: User, user: User, settings: dict[str, object], stays: bool
) -> None:
    client = sign_in(admin)

    client.put(PROVIDERS, json=PHOTO | {"key": KEY})
    change_user(user, allows_photos=True)

    assert client.put(PROVIDERS, json=settings | {"key": KEY}).status_code == 204
    assert allows_photos(user) is stays


def test_a_company_after_an_own_computer_needs_a_new_consent(admin: User, user: User) -> None:
    client = sign_in(admin)

    client.put(PROVIDERS, json=PHOTO | {"address": "http://localhost:8080/v1", "key": KEY})
    change_user(user, allows_photos=True)

    assert client.put(PROVIDERS, json=PHOTO | {"key": KEY}).status_code == 204
    assert not allows_photos(user)


def test_a_refused_company_ends_no_consent(admin: User, user: User) -> None:
    client = sign_in(admin)

    client.put(PROVIDERS, json=PHOTO | {"key": KEY})
    change_user(user, allows_photos=True)

    assert client.put(PROVIDERS, json=CLAUDE | {"kind": "photo"}).json()["code"] == "wrong_input"
    assert allows_photos(user)


def test_the_budget_shows_what_this_month_cost(admin: User) -> None:
    client = sign_in(admin)

    assert client.get(BUDGET).json() == {"monthly_budget": None, "spent_this_month": "0"}

    save(
        Work(
            kind=WorkKind.MUSIC,
            asked_at=admin.created_at,
            service="sample",
            model="music-1",
            cost=Decimal("0.3000"),
            result=WorkResult.SUCCEEDED,
            ended_at=admin.created_at,
        )
    )

    assert client.put(BUDGET, json={"monthly_budget": "20.50"}).status_code == 204
    assert client.get(BUDGET).json() == {"monthly_budget": "20.50", "spent_this_month": "0.3000"}

    assert client.put(BUDGET, json={"monthly_budget": None}).status_code == 204
    assert client.get(BUDGET).json()["monthly_budget"] is None
    assert find_actions() == [(admin.username, "change_budget", "budget")] * 2


def test_a_wrong_budget_changes_nothing(admin: User) -> None:
    client = sign_in(admin)

    assert client.put(BUDGET, json={"monthly_budget": "-1"}).status_code == 422
    assert client.put(BUDGET, json={}).status_code == 422
    assert client.get(BUDGET).json()["monthly_budget"] is None
    assert find_actions() == []
