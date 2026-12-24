import base64
import json
from http import HTTPStatus
from pathlib import Path

from pydantic import ValidationError

from app.clients.language_model import LanguageModel
from app.core.errors import AppError
from app.core.language import Language
from app.moods.automatic import RoomActivity, add_result
from app.moods.photo import clean_photo
from app.moods.schemas import Mood, Reading

PROMPT_PATH = Path(__file__).parent / "prompt.md"
ATTEMPTS = 2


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


def find_mood(answer: str) -> Mood | None:
    try:
        return Mood.model_validate_json(answer)
    except ValidationError:
        return None


def analyze_photo(
    language_model: LanguageModel, photo: bytes, media_type: str, language: Language
) -> Mood:
    photo_url = f"data:{media_type};base64,{base64.b64encode(photo).decode('ascii')}"

    instructions = write_instructions(language)

    for _ in range(ATTEMPTS):
        answer = language_model.ask_about_photo(instructions, photo_url)

        mood = find_mood(answer)

        if mood:
            return mood

    raise UnreadableMoodError


def read_room(
    language_model: LanguageModel, photo: bytes, language: Language, room: RoomActivity | None
) -> Reading:
    mood = analyze_photo(language_model, clean_photo(photo), "image/jpeg", language)
    room = add_result(room, mood.activity) if room else RoomActivity(mood.activity)

    return Reading(**mood.model_dump(), level=room.level, new_results=list(room.new_results))
