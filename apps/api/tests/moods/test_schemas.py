import pytest
from pydantic import ValidationError

from app.moods.schemas import Activity, Mood

VALID_MOOD = {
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


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("valence", 1.5),
        ("energy", -1.1),
        ("activity", "loud"),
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
