from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.users.models import User
from app.users.schemas import TermsVersion
from tests.samples import change_user, sign_in

PATH = "/api/users/me"
OLD_TIME = datetime(2026, 1, 1, tzinfo=UTC)

CHANGES = {
    "name": "Yeni Kahve",
    "username": "yeni_kahve",
    "bio": "Coffee and quiet music",
    "venue_type": "cafe",
    "language": "tr",
    "favourite_styles": ["jazz"],
}


def find_time_of_acceptance(user: User) -> datetime | None:
    with Session(engine) as session:
        return session.get_one(User, user.id).accepted_terms_at


def test_a_person_changes_the_own_account(user: User, other_user: User) -> None:
    client = sign_in(user)
    before = client.get(PATH).json()
    preferences = before["preferences"] | {
        "keeps_history": False,
        "crossfade_seconds": 5,
        "allows_photos": True,
    }

    changed = client.patch(PATH, json=CHANGES | {"preferences": preferences})

    assert changed.status_code == 200
    assert changed.json() == before | CHANGES | {"preferences": preferences}
    assert client.get(PATH).json() == changed.json()
    assert sign_in(other_user).get(PATH).json()["name"] == "Deniz Kaya"


def test_a_field_that_is_not_sent_stays_the_same(user: User) -> None:
    client = sign_in(user)
    client.patch(PATH, json=CHANGES)

    changed = client.patch(PATH, json={"bio": "", "name": None}).json()

    assert changed["bio"] == ""
    assert (changed["name"], changed["venue_type"]) == ("Yeni Kahve", "cafe")


def test_one_changed_preference_leaves_the_others_alone(user: User) -> None:
    client = sign_in(user)
    before = client.get(PATH).json()["preferences"]

    client.patch(PATH, json={"preferences": {"allows_photos": True}})
    client.patch(PATH, json={"preferences": {"allows_photos": False}})
    changed = client.patch(PATH, json={"preferences": {"crossfade_seconds": 5}}).json()

    assert changed["preferences"] == before | {"allows_photos": False, "crossfade_seconds": 5}


def test_a_person_can_remove_the_type_of_the_venue(user: User) -> None:
    client = sign_in(user)
    client.patch(PATH, json=CHANGES)

    assert client.patch(PATH, json={"venue_type": None}).json()["venue_type"] is None


def test_the_onboarding_ends_one_time(user: User) -> None:
    client = sign_in(user)

    assert not client.get(PATH).json()["has_finished_onboarding"]
    assert client.patch(PATH, json={"has_finished_onboarding": True}).json()[
        "has_finished_onboarding"
    ]
    assert client.patch(PATH, json={"has_finished_onboarding": False}).status_code == 422
    assert client.get(PATH).json()["has_finished_onboarding"]


def test_a_profile_change_does_not_accept_terms(user: User) -> None:
    client = sign_in(user)

    assert not client.patch(PATH, json={"bio": "Coffee"}).json()["has_accepted_terms"]
    assert find_time_of_acceptance(user) is None

    accepted = client.patch(PATH, json={"accepted_terms": TermsVersion.CURRENT})

    assert accepted.json()["has_accepted_terms"]
    assert find_time_of_acceptance(user) is not None


def test_a_person_accepts_new_terms_and_keeps_the_first_time(user: User) -> None:
    client = sign_in(user)
    acceptance = {"accepted_terms": TermsVersion.CURRENT}

    change_user(user, accepted_terms=date(2026, 1, 1), accepted_terms_at=OLD_TIME)

    assert not client.get(PATH).json()["has_accepted_terms"]
    assert client.patch(PATH, json={"accepted_terms": "2026-01-01"}).status_code == 422
    assert client.patch(PATH, json={"bio": "Coffee"}).json()["has_accepted_terms"] is False
    assert client.patch(PATH, json=acceptance).json()["has_accepted_terms"]

    first_time = find_time_of_acceptance(user)

    assert first_time is not None
    assert first_time > OLD_TIME
    assert client.patch(PATH, json=acceptance).status_code == 200
    assert find_time_of_acceptance(user) == first_time


@pytest.mark.parametrize(
    "changes",
    [
        {"name": " "},
        {"name": "a" * 51},
        {"username": "ab"},
        {"username": "Yeni"},
        {"username": "yeni-kahve"},
        {"username": "yeni_kahve\n"},
        {"bio": "a" * 301},
        {"venue_type": "school"},
        {"language": "de"},
        {"favourite_styles": ["unknown"]},
        {"favourite_styles": ["jazz"] * 31},
        {"preferences": {"crossfade_seconds": 13}},
        {"preferences": {"keeps_all": True}},
        {"role": "admin"},
        {"email": "other@example.com"},
        {"block_reason": None},
    ],
)
def test_a_wrong_change_is_refused(user: User, changes: dict[str, object]) -> None:
    client = sign_in(user)
    before = client.get(PATH).json()

    assert client.patch(PATH, json=changes).status_code == 422
    assert client.get(PATH).json() == before


def test_the_username_of_another_person_is_taken(user: User, other_user: User) -> None:
    refused = sign_in(user).patch(
        PATH, json={"username": other_user.username, "bio": "This is not saved"}
    )

    assert refused.status_code == 409
    assert refused.json()["code"] == "username_taken"
    assert sign_in(user).get(PATH).json()["bio"] == ""


def test_two_people_at_the_same_time_cannot_get_one_username(user: User, other_user: User) -> None:
    clients = [sign_in(user), sign_in(other_user)]

    def take(client: TestClient) -> int:
        return client.patch(PATH, json={"username": "best_cafe"}).status_code

    with ThreadPoolExecutor(max_workers=2) as threads:
        assert sorted(threads.map(take, clients)) == [200, 409]


def test_a_person_sees_if_a_username_is_free(user: User, other_user: User) -> None:
    client = sign_in(user)

    def is_free(username: str) -> bool:
        return bool(client.get(f"{PATH}/username", params={"username": username}).json()["is_free"])

    assert is_free("best_cafe")
    assert is_free(user.username)
    assert not is_free(other_user.username)
    assert client.get(f"{PATH}/username", params={"username": "a b"}).status_code == 422


@pytest.mark.parametrize(
    ("method", "path"), [("PATCH", PATH), ("GET", f"{PATH}/username?username=best_cafe")]
)
def test_a_visitor_changes_nothing(client: TestClient, method: str, path: str) -> None:
    assert client.request(method, path, json={}).status_code == 401
