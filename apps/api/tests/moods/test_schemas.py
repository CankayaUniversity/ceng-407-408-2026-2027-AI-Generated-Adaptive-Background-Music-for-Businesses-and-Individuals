import pytest
from pydantic import ValidationError

from app.moods.schemas import Activity, Mood

VALID_MOOD = {
    "place": "third wave coffee shop",
    "valence": 0.4,
    "texture": -0.9,
    "energy": -0.5,
    "activity": "quiet",
    "name": "Morning calm",
    "summary": "A small café in the morning light",
    "tags": ["calm", "warm"],
}


def test_valid_mood_is_accepted() -> None:
    mood = Mood.model_validate(VALID_MOOD)

    assert mood.activity is Activity.QUIET


def test_a_photo_without_a_place_has_a_mood() -> None:
    assert Mood.model_validate(VALID_MOOD | {"place": None}).place is None


def test_the_place_is_found_before_the_scores() -> None:
    assert next(iter(Mood.model_json_schema()["properties"])) == "place"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("valence", 1.5),
        ("energy", -1.1),
        ("activity", "loud"),
        ("place", ""),
        ("place", "a" * 61),
        ("name", ""),
        ("name", "a" * 41),
        ("summary", "   "),
        ("tags", []),
        ("artist", "someone"),
    ],
)
def test_broken_mood_is_rejected(field: str, value: object) -> None:
    with pytest.raises(ValidationError):
        Mood.model_validate(VALID_MOOD | {field: value})
