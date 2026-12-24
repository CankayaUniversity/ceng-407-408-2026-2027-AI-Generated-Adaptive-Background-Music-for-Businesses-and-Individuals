import json

import pytest

from app.core.language import Language
from app.moods.service import UnreadableMoodError, analyze_photo

ANSWER = {
    "valence": 0.4,
    "texture": -0.6,
    "energy": -0.3,
    "activity": "quiet",
    "summary": "A calm cafe with warm light",
    "tags": ["warm", "calm"],
}


class StandInLanguageModel:
    def __init__(self, answer: str) -> None:
        self.answer = answer
        self.instructions = ""
        self.photo_url = ""

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        self.instructions = instructions
        self.photo_url = photo_url

        return self.answer


def test_photo_becomes_a_mood() -> None:
    language_model = StandInLanguageModel(json.dumps(ANSWER))

    mood = analyze_photo(language_model, b"photo", "image/jpeg", Language.TURKISH)

    assert mood.valence == 0.4
    assert language_model.photo_url == "data:image/jpeg;base64,cGhvdG8="
    assert "in Turkish" in language_model.instructions


def test_broken_answer_is_reported() -> None:
    language_model = StandInLanguageModel("not json")

    with pytest.raises(UnreadableMoodError):
        analyze_photo(language_model, b"photo", "image/jpeg", Language.ENGLISH)
