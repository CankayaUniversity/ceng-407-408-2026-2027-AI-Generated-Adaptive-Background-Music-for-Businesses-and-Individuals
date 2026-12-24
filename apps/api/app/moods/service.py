import base64
from http import HTTPStatus
from pathlib import Path

from app.clients.language_model import PhotoReader, ask_for_answer, describe_answer
from app.core.errors import AppError
from app.core.language import Language
from app.moods.automatic import RoomActivity, add_result
from app.moods.photo import clean_photo
from app.moods.schemas import Mood, Reading

PROMPT_PATH = Path(__file__).parent / "prompt.md"


class UnreadableMoodError(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "unreadable_mood"


def write_instructions(language: Language) -> str:
    prompt = PROMPT_PATH.read_text(encoding="utf-8")

    return (
        f"{prompt}\nWrite the summary and the tags in {language.english_name}.\n"
        f"{describe_answer(Mood.model_json_schema())}"
    )


def analyze_photo(
    language_model: PhotoReader, photo: bytes, media_type: str, language: Language
) -> Mood:
    photo_url = f"data:{media_type};base64,{base64.b64encode(photo).decode('ascii')}"

    instructions = write_instructions(language)

    return ask_for_answer(
        lambda: language_model.ask_about_photo(instructions, photo_url),
        Mood.model_validate_json,
        UnreadableMoodError,
    )


def read_room(
    language_model: PhotoReader, photo: bytes, language: Language, room: RoomActivity | None
) -> Reading:
    mood = analyze_photo(language_model, clean_photo(photo), "image/jpeg", language)
    room = add_result(room, mood.activity) if room else RoomActivity(mood.activity)

    return Reading(**mood.model_dump(), level=room.level, new_results=list(room.new_results))
