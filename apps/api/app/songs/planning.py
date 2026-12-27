from collections.abc import Callable
from http import HTTPStatus
from pathlib import Path
from string import Template
from typing import Any, NoReturn

import sqlalchemy as sa
from pydantic import TypeAdapter
from sqlalchemy.orm import Session

from app.clients.language_model.service import (
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
    Question,
    WrongAnswer,
    ask_for_answer,
)
from app.core.errors import AppError
from app.core.language import Language
from app.moods.schemas import Scores
from app.songs.checks import (
    FEWEST_SUPPORTING_PLAYERS,
    TECHNICAL_WORDS,
    WIDEST_TEMPO_STEP,
    find_faults,
)
from app.songs.directions import draw_directions
from app.songs.models import FailureReason, Wishes, copy_wishes
from app.songs.recipes import RecipeHints, draw_recipes
from app.songs.schemas import (
    FEWEST_SECTIONS,
    MOST_SECTIONS,
    MOST_SUPPORTING_PLAYERS,
    MS_FOR_A_SECTION,
    PlanAnswer,
    RecentSong,
    Refusal,
    RefusalReason,
    Room,
    SongChange,
    SongPlan,
    SongRequest,
)
from app.users.models import User
from app.users.service import find_chosen_styles
from app.users.styles import find_genres, find_style_words

INSTRUCTIONS = Template((Path(__file__).parent / "prompt.txt").read_text(encoding="utf-8"))
NOTHING_TO_REFUSE = "there is no wish to refuse"
PLAN_ANSWER: TypeAdapter[SongPlan | Refusal] = TypeAdapter(PlanAnswer)
ONLY_FOR_OUR_CODE = {"title_language", "recent_songs"}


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
        case LanguageModelUnavailable():
            return FailureReason.UNAVAILABLE
        case _:
            raise error


def read_recent_songs(session: Session, select: sa.Select[Any]) -> list[RecentSong]:
    return [RecentSong.model_validate(row, from_attributes=True) for row in session.execute(select)]


def count_sections(length_ms: int) -> int:
    return min(max(round(length_ms / MS_FOR_A_SECTION), FEWEST_SECTIONS), MOST_SECTIONS)


def describe_work(session: Session, user_id: int, wishes: Wishes) -> dict[str, Any]:
    values = copy_wishes(wishes)
    slugs = find_chosen_styles(session, user_id)

    return values | {
        "sections": count_sections(values.pop("length_ms")),
        "place": wishes.place or session.get_one(User, user_id).venue_type,
        "favourite_styles": find_style_words(slugs),
    }


def describe_room(session: Session, user_id: int, wishes: Wishes) -> Room:
    work = describe_work(session, user_id, wishes)

    return Room.model_validate({name: work[name] for name in Room.model_fields})


def make_song_requests(
    session: Session, user_id: int, wishes: Wishes, hints: RecipeHints, songs: int
) -> list[SongRequest]:
    work = describe_work(session, user_id, wishes)
    mood = Scores(valence=wishes.valence, texture=wishes.texture, energy=wishes.energy)
    genres = find_genres(find_chosen_styles(session, user_id))
    hands = draw_recipes(mood, wishes.wish, genres, hints, songs)

    return [
        SongRequest(
            **work, recent_songs=[*hints.recent_songs], recipes=recipes, direction=direction
        )
        for recipes, direction in zip(hands, draw_directions(songs), strict=True)
    ]


def make_change_request(
    session: Session, user_id: int, wishes: Wishes, change: SongChange
) -> SongRequest:
    work = describe_work(session, user_id, wishes)

    return SongRequest(**work, recent_songs=[], recipes=[], change=change)


def write_question(title_language: Language) -> Question:
    instructions = INSTRUCTIONS.substitute(
        language=title_language.english_name,
        technical_words=", ".join(TECHNICAL_WORDS),
        tempo_step=WIDEST_TEMPO_STEP,
        fewest_players=FEWEST_SUPPORTING_PLAYERS,
        most_players=MOST_SUPPORTING_PLAYERS,
    )

    return Question(instructions, PLAN_ANSWER.json_schema())


def write_data(request: SongRequest, problem: str | None) -> str:
    data = request.model_copy(update={"last_problem": problem})

    return data.model_dump_json(exclude=ONLY_FOR_OUR_CODE, exclude_none=True)


def raise_refusal(reason: RefusalReason) -> NoReturn:
    match reason:
        case RefusalReason.ARTIST_NAME:
            raise ArtistNameRefused
        case RefusalReason.HARMFUL_TEXT:
            raise HarmfulTextRefused


def read_answer(text: str, request: SongRequest) -> SongPlan:
    answer = PLAN_ANSWER.validate_json(text)

    if isinstance(answer, Refusal):
        if request.wish or request.change:
            raise_refusal(answer.reason)

        raise WrongAnswer(NOTHING_TO_REFUSE)

    faults = list(find_faults(answer, request))

    if faults:
        raise WrongAnswer("; ".join(faults))

    return answer


def plan_song[Kept](
    language_model: LanguageModel, request: SongRequest, keep: Callable[[SongPlan], Kept]
) -> Kept:
    question = write_question(request.title_language)

    return ask_for_answer(
        lambda problem: language_model.ask_about_text(question, write_data(request, problem)),
        lambda text: keep(read_answer(text, request)),
        UnreadableSongPlan,
    )
