from collections.abc import Callable, Sequence
from dataclasses import dataclass
from http import HTTPStatus
from pathlib import Path
from typing import Any

import sqlalchemy as sa
from pydantic import BaseModel, TypeAdapter
from sqlalchemy.orm import Session

from app.clients.language_model import (
    LanguageModel,
    LanguageModelRefused,
    WrongAnswer,
    ask_for_answer,
    describe_answer,
)
from app.core.errors import AppError
from app.core.language import Language
from app.moods.schemas import Scores
from app.songs.checks import find_faults
from app.songs.models import FailureReason, Wishes, copy_wishes
from app.songs.recipes import draw_recipes
from app.songs.schemas import (
    FEWEST_SECTIONS,
    MOST_SECTIONS,
    MS_FOR_A_SECTION,
    PlanAnswer,
    RecentSong,
    Refusal,
    RefusalReason,
    SongChange,
    SongIdea,
    SongPlan,
    SongRequest,
)
from app.users.models import User
from app.users.service import find_chosen_styles
from app.users.styles import find_genres, find_style_words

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
    list_songs: Callable[[Plan], Sequence[SongIdea]]


ONE_SONG = PlanningWork(PROMPT_PATH, PLAN_ANSWER, lambda plan: [plan])


def read_recent_songs(session: Session, select: sa.Select[Any]) -> list[RecentSong]:
    return [RecentSong.model_validate(row, from_attributes=True) for row in session.execute(select)]


def count_sections(length_ms: int) -> int:
    return min(max(round(length_ms / MS_FOR_A_SECTION), FEWEST_SECTIONS), MOST_SECTIONS)


def make_song_request(
    session: Session,
    user_id: int,
    wishes: Wishes,
    recent_songs: Sequence[RecentSong],
    change: SongChange | None = None,
) -> SongRequest:
    values = copy_wishes(wishes)
    sections = count_sections(values.pop("length_ms"))
    mood = Scores(valence=wishes.valence, texture=wishes.texture, energy=wishes.energy)
    slugs = find_chosen_styles(session, user_id)

    if change is None:
        recipes = draw_recipes(mood, wishes.wish, recent_songs, find_genres(slugs))
    else:
        recipes = []

    return SongRequest(
        **values,
        place=session.get_one(User, user_id).venue_type,
        favourite_styles=find_style_words(slugs),
        recipes=recipes,
        sections=sections,
        recent_songs=list(recent_songs),
        change=change,
    )


def write_instructions[Plan: BaseModel](work: PlanningWork[Plan], title_language: Language) -> str:
    rules = RULES_PATH.read_text(encoding="utf-8")
    prompt = work.prompt_path.read_text(encoding="utf-8")
    language = title_language.english_name

    return (
        f"{rules}\n{prompt}\n"
        f"Write each title, each description and all tags in {language}.\n"
        f"{describe_answer(work.answer.json_schema())}"
    )


def write_data(request: SongRequest, problem: str | None) -> str:
    data = request.model_copy(update={"last_problem": problem})

    return data.model_dump_json(exclude={"title_language"}, exclude_none=True)


def read_answer[Plan: BaseModel](
    work: PlanningWork[Plan], text: str, request: SongRequest
) -> Plan | Refusal:
    answer = work.answer.validate_json(text)

    if not isinstance(answer, Refusal):
        faults = find_faults(work.list_songs(answer), request)
    elif request.wish or request.change:
        faults = []
    else:
        faults = ["there is no wish to refuse"]

    if faults:
        raise WrongAnswer("; ".join(faults))

    return answer


def plan_songs[Plan: BaseModel](
    language_model: LanguageModel, work: PlanningWork[Plan], request: SongRequest
) -> Plan:
    instructions = write_instructions(work, request.title_language)

    answer = ask_for_answer(
        lambda problem: language_model.ask_about_text(instructions, write_data(request, problem)),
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
