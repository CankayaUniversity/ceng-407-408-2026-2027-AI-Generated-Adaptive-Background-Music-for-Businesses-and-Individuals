import json
from datetime import UTC, datetime, timedelta
from io import BytesIO

import pytest
import sqlalchemy as sa
from httpx2 import Response
from PIL import Image
from sqlalchemy.orm import Session

from app.auth.models import LoginSession
from app.clients.language_model.service import LanguageModelUnavailable
from app.core.database import engine
from app.core.language import Language
from app.core.photo import MAX_PHOTO_BYTES
from app.main import app
from app.songs.models import Work, WorkError, WorkKind, WorkResult
from app.users.models import User
from tests.moods.samples import MOOD, answer_with, find_activities, make_photo, use_model
from tests.samples import change_user, sign_in

ANALYSIS = "/api/moods/analysis"
WORDS = {"words": "rainy evening, candles, quiet talks"}


def send_photo(user: User, query: str = "", photo: bytes | None = None) -> Response:
    return sign_in(user).post(f"{ANALYSIS}{query}", content=photo or make_photo())


def send_words(user: User, body: dict[str, str] | None = None) -> Response:
    return sign_in(user).post("/api/moods/words", json=body or WORDS)


def test_a_photo_becomes_a_saved_mood(photographer: User) -> None:
    model = use_model(answer_with())

    reading = send_photo(photographer).json()
    saved = sign_in(photographer).get(f"/api/moods/{reading['saved_id']}").json()

    assert reading == MOOD | {
        "saved_id": saved["id"],
        "level": "quiet",
        "new_results": [],
    }
    assert saved == MOOD | {
        "id": saved["id"],
        "source": "photo",
        "created_at": saved["created_at"],
    }

    [(_, photo)] = model.requests

    assert isinstance(photo, bytes)

    with Image.open(BytesIO(photo)) as sent:
        assert sent.format == "JPEG"


def test_words_become_a_saved_mood(user: User) -> None:
    model = use_model(answer_with(result="mood"))

    response = send_words(user)
    saved = response.json()

    assert response.status_code == 201
    assert saved == MOOD | {
        "id": saved["id"],
        "source": "words",
        "created_at": saved["created_at"],
    }
    assert sign_in(user).get("/api/moods").json()["items"] == [saved]
    assert json.loads(model.requests[0][1]) == WORDS


def test_the_mood_is_in_the_language_of_the_account(photographer: User) -> None:
    change_user(photographer, language=Language.TURKISH)
    model = use_model(answer_with(), answer_with(result="mood"))

    send_photo(photographer)
    send_words(photographer)

    assert ["tags in Turkish." in instructions for instructions, _ in model.requests] == [True] * 2


def test_no_connection_waits_for_the_model(photographer: User) -> None:
    model = use_model(answer_with(), answer_with(result="mood"))

    send_photo(photographer)
    send_words(photographer)

    assert model.open_connections == [0, 0]


def test_each_question_about_a_mood_is_saved_as_work(photographer: User) -> None:
    use_model("no mood", answer_with(), LanguageModelUnavailable())

    send_photo(photographer)
    send_words(photographer)

    with Session(engine) as session:
        saved = session.scalars(sa.select(Work).order_by(Work.id)).all()

    assert [(work.kind, work.result, work.error) for work in saved] == [
        (WorkKind.PHOTO, WorkResult.SUCCEEDED, None),
        (WorkKind.PHOTO, WorkResult.SUCCEEDED, None),
        (WorkKind.WORDS, WorkResult.FAILED, WorkError.UNREACHABLE),
    ]
    assert {(work.user_id, work.service, work.model) for work in saved} == {
        (photographer.id, "example", "example-1")
    }


@pytest.mark.parametrize(
    ("path", "body", "status"),
    [
        (ANALYSIS, make_photo(), 200),
        ("/api/moods/words", json.dumps(WORDS).encode(), 201),
    ],
    ids=["photo", "words"],
)
def test_a_login_that_is_renewed_can_ask_for_a_mood(
    photographer: User, path: str, body: bytes, status: int
) -> None:
    use_model(answer_with() if path == ANALYSIS else answer_with(result="mood"))
    client = sign_in(photographer)

    with engine.begin() as connection:
        yesterday = datetime.now(UTC) - timedelta(days=1)
        connection.execute(sa.update(LoginSession).values(last_used_at=yesterday))

    response = client.post(path, content=body, headers={"Content-Type": "application/json"})

    assert response.status_code == status
    assert "set-cookie" in response.headers


@pytest.mark.parametrize(
    ("query", "level", "new_results", "saved_activities"),
    [
        ("?level=quiet", "quiet", [], []),
        ("?level=busy", "busy", ["quiet"], []),
        ("?level=busy&new_results=quiet", "busy", ["quiet", "quiet"], []),
        ("?level=busy&new_results=quiet&new_results=quiet", "quiet", [], ["quiet"]),
    ],
    ids=["the same level", "a first new result", "a second equal result", "a third equal result"],
)
def test_automatic_mode_saves_a_mood_only_when_the_level_changes(
    photographer: User,
    query: str,
    level: str,
    new_results: list[str],
    saved_activities: list[str],
) -> None:
    use_model(answer_with())

    reading = send_photo(photographer, query).json()

    assert reading["level"] == level
    assert reading["new_results"] == new_results
    assert find_activities(photographer) == saved_activities
    assert (reading["saved_id"] is not None) == bool(saved_activities)


@pytest.mark.parametrize("query", ["?level=loud", "?level=busy" + "&new_results=quiet" * 3])
def test_a_wrong_level_is_refused(photographer: User, query: str) -> None:
    assert send_photo(photographer, query).json()["code"] == "wrong_input"


@pytest.mark.parametrize(
    ("photo", "answers", "status", "code"),
    [
        (b"not a photo", [], 422, "unreadable_photo"),
        (bytes(MAX_PHOTO_BYTES + 1), [], 413, "too_large"),
        (make_photo(), ["no mood", "no mood"], 502, "unreadable_mood"),
        (make_photo(), [LanguageModelUnavailable()], 503, "not_available"),
    ],
    ids=["broken photo", "large photo", "wrong answers of the model", "no answer of the model"],
)
def test_a_photo_without_a_mood_has_a_message(
    photographer: User, photo: bytes, answers: list[str | Exception], status: int, code: str
) -> None:
    use_model(*answers)

    response = send_photo(photographer, photo=photo)

    assert response.status_code == status
    assert response.json()["code"] == code
    assert response.json()["message"]
    assert find_activities(photographer) == []


@pytest.mark.parametrize(
    ("answers", "status", "code"),
    [
        (['{"result": "harmful_text"}'], 422, "harmful_text_refused"),
        (["no mood", "no mood"], 502, "unreadable_mood"),
        ([LanguageModelUnavailable()], 503, "not_available"),
    ],
    ids=["harmful words", "wrong answers of the model", "no answer of the model"],
)
def test_words_without_a_mood_have_a_message(
    user: User, answers: list[str | Exception], status: int, code: str
) -> None:
    use_model(*answers)

    response = send_words(user)

    assert response.status_code == status
    assert response.json()["code"] == code
    assert response.json()["message"]
    assert find_activities(user) == []


@pytest.mark.parametrize(
    "body", [{"words": "  "}, {"words": "a" * 301}, {"words": "rain", "language": "tr"}]
)
def test_wrong_words_never_reach_the_model(user: User, body: dict[str, str]) -> None:
    model = use_model()

    assert send_words(user, body).status_code == 422
    assert model.requests == []


def test_a_service_that_nobody_set_up_is_not_available(photographer: User) -> None:
    answers = [send_photo(photographer), send_words(photographer)]

    assert app.dependency_overrides == {}
    assert [answer.status_code for answer in answers] == [503, 503]
    assert [answer.json()["code"] for answer in answers] == ["not_available"] * 2


def test_a_person_can_send_four_photos_in_a_minute(photographer: User, other_user: User) -> None:
    change_user(other_user, allows_photos=True)
    model = use_model(*[answer_with()] * 5)

    answers = [send_photo(photographer).status_code for _ in range(5)]

    assert answers == [200] * 4 + [429]
    assert len(model.requests) == 4
    assert send_photo(other_user).status_code == 200


def test_a_person_can_send_ten_texts_in_a_minute(user: User, other_user: User) -> None:
    model = use_model(*[answer_with(result="mood")] * 11)

    answers = [send_words(user).status_code for _ in range(11)]

    assert answers == [201] * 10 + [429]
    assert len(model.requests) == 10
    assert send_words(other_user).status_code == 201
