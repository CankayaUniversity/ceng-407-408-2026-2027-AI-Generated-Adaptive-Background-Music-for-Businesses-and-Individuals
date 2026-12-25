from collections.abc import Callable, Sequence
from dataclasses import dataclass
from http import HTTPStatus
from pathlib import Path

from pydantic import BaseModel, TypeAdapter

from app.clients.language_model import (
    LanguageModel,
    LanguageModelRefused,
    WrongAnswer,
    ask_for_answer,
    describe_answer,
)
from app.core.errors import AppError
from app.core.language import Language
from app.songs.models import FailureReason, Wishes, copy_wishes
from app.songs.schemas import (
    PlanAnswer,
    Refusal,
    RefusalReason,
    SongPlan,
    SongRequest,
)

RULES_PATH = Path(__file__).parent / "rules.txt"
PROMPT_PATH = Path(__file__).parent / "prompt.txt"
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


ERRORS_WITHOUT_A_PLAN = (
    ArtistNameRefused,
    HarmfulTextRefused,
    UnreadableSongPlan,
    LanguageModelRefused,
)


def find_failure_reason(error: Exception) -> FailureReason:
    match error:
        case ArtistNameRefused():
            return FailureReason.ARTIST_NAME
        case HarmfulTextRefused():
            return FailureReason.HARMFUL_TEXT
        case UnreadableSongPlan() | LanguageModelRefused():
            return FailureReason.OTHER
        case _:
            raise error


@dataclass(frozen=True)
class PlanningWork[Plan: BaseModel]:
    prompt_path: Path
    answer: TypeAdapter[Plan | Refusal]
    list_titles: Callable[[Plan], list[str]]


ONE_SONG = PlanningWork(PROMPT_PATH, PLAN_ANSWER, lambda plan: [plan.title])


def make_song_request(
    wishes: Wishes, favourite_styles: Sequence[str], recent_titles: Sequence[str | None]
) -> SongRequest:
    values = copy_wishes(wishes)

    del values["length_ms"]

    return SongRequest.model_validate(
        values | {"favourite_styles": favourite_styles, "recent_titles": recent_titles}
    )


def write_instructions[Plan: BaseModel](work: PlanningWork[Plan], title_language: Language) -> str:
    rules = RULES_PATH.read_text(encoding="utf-8")
    prompt = work.prompt_path.read_text(encoding="utf-8")
    language = title_language.english_name

    return (
        f"{rules}\n{prompt}\n## The answer\n\n"
        f"Write each title, each description and all tags in {language}.\n"
        f"{describe_answer(work.answer.json_schema())}"
    )


def simplify_title(title: str) -> str:
    return title.replace("İ", "I").upper()


def has_only_new_titles(titles: Sequence[str], recent_titles: Sequence[str]) -> bool:
    new_titles = {simplify_title(title) for title in titles}

    return len(new_titles) == len(titles) and new_titles.isdisjoint(
        simplify_title(title) for title in recent_titles
    )


def read_answer[Plan: BaseModel](
    work: PlanningWork[Plan], text: str, request: SongRequest
) -> Plan | Refusal:
    answer = work.answer.validate_json(text)

    if isinstance(answer, Refusal):
        is_right = bool(request.wish)
    else:
        is_right = has_only_new_titles(work.list_titles(answer), request.recent_titles)

    if not is_right:
        raise WrongAnswer

    return answer


def plan_songs[Plan: BaseModel](
    language_model: LanguageModel, work: PlanningWork[Plan], request: SongRequest
) -> Plan:
    instructions = write_instructions(work, request.title_language)
    data = request.model_dump_json(exclude={"title_language"}, exclude_none=True)

    answer = ask_for_answer(
        lambda: language_model.ask_about_text(instructions, data),
        lambda text: read_answer(work, text, request),
        UnreadableSongPlan,
    )

    if not isinstance(answer, Refusal):
        return answer

    match answer.reason:
        case RefusalReason.ARTIST_NAME:
            raise ArtistNameRefused
        case RefusalReason.HARMFUL_TEXT:
            raise HarmfulTextRefused


def plan_song(language_model: LanguageModel, request: SongRequest) -> SongPlan:
    return plan_songs(language_model, ONE_SONG, request)
