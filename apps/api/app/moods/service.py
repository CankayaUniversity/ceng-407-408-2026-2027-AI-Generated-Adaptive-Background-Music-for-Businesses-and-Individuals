import base64
import json
from http import HTTPStatus
from pathlib import Path

from pydantic import ValidationError

from app.clients.language_model import LanguageModel
from app.core.errors import AppError
from app.core.language import Language
from app.moods.photo import clean_photo
from app.moods.schemas import Mood

PROMPT_PATH = Path(__file__).parent / "prompt.md"


class UnreadableMoodError(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "unreadable_mood"


def write_instructions(language: Language) -> str:
    prompt = PROMPT_PATH.read_text(encoding="utf-8")
    schema = json.dumps(Mood.model_json_schema())

    return (
        f"{prompt}\nWrite the summary and the tags in {language.name.capitalize()}.\n"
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


def read_room(language_model: LanguageModel, photo: bytes, language: Language) -> Mood:
    return analyze_photo(language_model, clean_photo(photo), "image/jpeg", language)
