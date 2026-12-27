from datetime import UTC, datetime

from fastapi.testclient import TestClient

from app.users.models import User
from tests.samples import change_user, sign_in


def test_a_user_reads_only_the_own_account(user: User, other_user: User) -> None:
    change_user(user, bio="Coffee", venue_type="cafe", finished_onboarding_at=datetime.now(UTC))

    assert sign_in(user).get("/api/users/me").json() == {
        "id": str(user.public_id),
        "email": user.email,
        "username": "kule_kahve",
        "name": "Kule Kahve",
        "role": "user",
        "admin_door": None,
        "bio": "Coffee",
        "picture": None,
        "venue_type": "cafe",
        "favourite_styles": [],
        "language": "en",
        "preferences": {
            "keeps_history": True,
            "plays_similar_songs": True,
            "tells_about_followers": True,
            "crossfade_seconds": 0,
            "allows_photos": False,
        },
        "has_accepted_terms": False,
        "has_finished_onboarding": True,
    }
    assert sign_in(other_user).get("/api/users/me").json()["email"] == other_user.email


def test_a_visitor_has_no_account(client: TestClient) -> None:
    response = client.get("/api/users/me")

    assert response.status_code == 401
    assert response.json()["code"] == "not_signed_in"
