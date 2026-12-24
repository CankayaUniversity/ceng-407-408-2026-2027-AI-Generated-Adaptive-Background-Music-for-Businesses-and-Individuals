from http import HTTPStatus
from pathlib import Path

from pydantic import TypeAdapter

from app.clients.language_model import (
    LanguageModel,
    WrongAnswer,
    ask_for_answer,
    describe_answer,
)
from app.core.errors import AppError
from app.core.language import Language
from app.songs.schemas import (
    PlanAnswer,
    Refusal,
    RefusalReason,
    SongPlan,
    SongRequest,
)

PROMPT_PATH = Path(__file__).parent / "prompt.md"
PLAN_ANSWER: TypeAdapter[SongPlan | Refusal] = TypeAdapter(PlanAnswer)


class UnreadableSongPlan(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "unreadable_song_plan"


class ArtistNameRefused(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "artist_name_refused"


class HarmfulTextRefused(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "harmful_text_refused"


def write_instructions(title_language: Language) -> str:
    prompt = PROMPT_PATH.read_text(encoding="utf-8")

    return (
        f"{prompt}\nWrite the title in {title_language.english_name}.\n"
        f"{describe_answer(PLAN_ANSWER.json_schema())}"
    )


def simplify_title(title: str) -> str:
    return title.replace("İ", "I").upper()


def read_answer(text: str, request: SongRequest) -> SongPlan | Refusal:
    answer = PLAN_ANSWER.validate_json(text)

    match answer:
        case SongPlan():
            recent_titles = {simplify_title(title) for title in request.recent_titles}

            if simplify_title(answer.title) in recent_titles:
                raise WrongAnswer
        case Refusal():
            if not request.wish:
                raise WrongAnswer

    return answer


def plan_song(language_model: LanguageModel, request: SongRequest) -> SongPlan:
    instructions = write_instructions(request.title_language)
    data = request.model_dump_json(exclude={"title_language"}, exclude_none=True)

    answer = ask_for_answer(
        lambda: language_model.ask_about_text(instructions, data),
        lambda text: read_answer(text, request),
        UnreadableSongPlan,
    )

    if isinstance(answer, SongPlan):
        return answer

    match answer.reason:
        case RefusalReason.ARTIST_NAME:
            raise ArtistNameRefused
        case RefusalReason.HARMFUL_TEXT:
            raise HarmfulTextRefused
