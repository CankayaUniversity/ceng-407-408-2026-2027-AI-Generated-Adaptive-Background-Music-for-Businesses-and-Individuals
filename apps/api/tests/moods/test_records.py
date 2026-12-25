from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app.core.database import engine
from app.moods.schemas import MoodSource
from app.users.models import User
from tests.moods.samples import MOOD, add_mood, find_activities
from tests.samples import sign_in

START = datetime(2026, 5, 1, 12, tzinfo=UTC)


@pytest.mark.parametrize("score", ["valence", "texture", "energy"])
@pytest.mark.parametrize("value", [-1.1, 1.1])
def test_the_database_refuses_a_wrong_score(user: User, score: str, value: float) -> None:
    with pytest.raises(IntegrityError):
        add_mood(user, **{score: value})


def test_the_moods_go_away_with_their_user(user: User, other_user: User) -> None:
    add_mood(user)
    add_mood(other_user)

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == user.id))

    assert find_activities(user) == []
    assert len(find_activities(other_user)) == 1


def test_a_person_reads_a_saved_mood(user: User) -> None:
    mood = add_mood(user, source=MoodSource.WORDS, created_at=START)

    assert sign_in(user).get(f"/api/moods/{mood.public_id}").json() == MOOD | {
        "id": str(mood.public_id),
        "source": "words",
        "created_at": "2026-05-01T12:00:00Z",
    }


def test_the_list_has_only_own_moods_with_the_newest_first(user: User, other_user: User) -> None:
    moods = [add_mood(user, created_at=START + timedelta(minutes=place)) for place in range(51)]
    add_mood(other_user)

    client = sign_in(user)
    first = client.get("/api/moods").json()
    second = client.get("/api/moods", params={"cursor": first["next"]}).json()

    shown = [mood["id"] for mood in first["items"] + second["items"]]

    assert shown == [str(mood.public_id) for mood in reversed(moods)]
    assert len(first["items"]) == 50
    assert second["next"] is None


def test_a_person_deletes_a_mood_one_time(user: User) -> None:
    mood = add_mood(user)
    add_mood(user, activity="busy")
    client = sign_in(user)

    answers = [client.delete(f"/api/moods/{mood.public_id}").status_code for _ in range(2)]

    assert answers == [204, 404]
    assert find_activities(user) == ["busy"]


@pytest.mark.parametrize("method", ["GET", "DELETE"])
def test_the_mood_of_another_person_does_not_exist(
    user: User, other_user: User, method: str
) -> None:
    mood = add_mood(user)
    client = sign_in(other_user)

    of_another_person = client.request(method, f"/api/moods/{mood.public_id}")
    unknown = client.request(method, f"/api/moods/{uuid4()}")

    assert of_another_person.status_code == unknown.status_code == 404
    assert of_another_person.json() == unknown.json()
    assert len(find_activities(user)) == 1


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("POST", "/api/moods/analysis"),
        ("POST", "/api/moods/words"),
        ("GET", "/api/moods"),
        ("GET", "/api/moods/00000000-0000-4000-8000-000000000000"),
        ("DELETE", "/api/moods/00000000-0000-4000-8000-000000000000"),
    ],
)
@pytest.mark.usefixtures("empty_database")
def test_a_visitor_has_no_moods(client: TestClient, method: str, path: str) -> None:
    assert client.request(method, path, json={"words": "rain"}).status_code == 401
