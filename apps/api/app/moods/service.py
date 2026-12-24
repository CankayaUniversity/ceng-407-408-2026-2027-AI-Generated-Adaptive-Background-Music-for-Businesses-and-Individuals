import base64
import json
from enum import StrEnum
from pathlib import Path

from pydantic import ValidationError

from app.clients.language_model import LanguageModel
from app.moods.schemas import Mood

PROMPT_PATH = Path(__file__).parent / "prompt.md"


class Language(StrEnum):
    TURKISH = "Turkish"
    ENGLISH = "English"


class UnreadableMoodError(Exception):
    pass


def write_instructions(language: Language) -> str:
    prompt = PROMPT_PATH.read_text(encoding="utf-8")
    schema = json.dumps(Mood.model_json_schema())

    return (
        f"{prompt}\nWrite the summary and the tags in {language}.\n"
        f"Answer with one JSON object that follows this JSON schema:\n{schema}"
    )


def analyze_photo(
    language_model: LanguageModel, photo: bytes, media_type: str, language: Language
) -> Mood:
    photo_url = f"data:{media_type};base64,{base64.b64encode(photo).decode('ascii')}"

    answer = language_model.ask_about_photo(write_instructions(language), photo_url)

    try:
        return Mood.model_validate_json(answer)
    except ValidationError:
        raise UnreadableMoodError from None
