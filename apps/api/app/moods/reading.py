import base64
from collections.abc import Callable
from http import HTTPStatus
from pathlib import Path
from typing import Any

from pydantic import TypeAdapter

from app.admin.service import ServiceNotReady
from app.clients.language_model import (
    LanguageModel,
    LanguageModelUnavailable,
    PhotoReader,
    ask_for_answer,
    describe_answer,
)
from app.core.errors import AppError
from app.core.language import Language
from app.moods.schemas import HarmfulText, Mood, MoodOfWords, MoodWords, WordsAnswer
from app.songs.planning import HarmfulTextRefused

PHOTO_PROMPT = Path(__file__).parent / "photo_prompt.txt"
WORDS_PROMPT = Path(__file__).parent / "words_prompt.txt"

WORDS_ANSWER: TypeAdapter[MoodOfWords | HarmfulText] = TypeAdapter(WordsAnswer)


class UnreadableMood(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "unreadable_mood"


def write_instructions(prompt: Path, language: Language, answer: dict[str, Any]) -> str:
    return (
        f"{prompt.read_text(encoding='utf-8')}\n"
        f"Write the name, the summary and the tags in {language.english_name}.\n"
        f"{describe_answer(answer)}"
    )


def ask_while_the_person_waits[Answer](
    ask: Callable[[], str], read: Callable[[str], Answer]
) -> Answer:
    try:
        return ask_for_answer(lambda _: ask(), read, UnreadableMood)
    except LanguageModelUnavailable:
        raise ServiceNotReady from None


def find_mood_of_photo(photo_reader: PhotoReader, photo: bytes, language: Language) -> Mood:
    photo_url = f"data:image/jpeg;base64,{base64.b64encode(photo).decode('ascii')}"
    instructions = write_instructions(PHOTO_PROMPT, language, Mood.model_json_schema())

    return ask_while_the_person_waits(
        lambda: photo_reader.ask_about_photo(instructions, photo_url), Mood.model_validate_json
    )


def find_mood_of_words(language_model: LanguageModel, words: MoodWords, language: Language) -> Mood:
    instructions = write_instructions(WORDS_PROMPT, language, WORDS_ANSWER.json_schema())

    answer = ask_while_the_person_waits(
        lambda: language_model.ask_about_text(instructions, words.model_dump_json()),
        WORDS_ANSWER.validate_json,
    )

    match answer:
        case MoodOfWords():
            return Mood.model_validate(answer.model_dump(exclude={"result"}))
        case HarmfulText():
            raise HarmfulTextRefused
