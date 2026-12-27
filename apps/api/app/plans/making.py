import logging
from collections.abc import Iterator, Sequence
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from datetime import UTC, datetime
from functools import partial
from typing import Any

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.service import ServiceNotReady
from app.clients.language_model.service import LanguageModel, LanguageModelUnavailable, WrongAnswer
from app.core.database import Connect, engine
from app.plans.models import SavedPlan, SavedPlannedSong
from app.plans.schemas import SONGS_OF_A_PLAN, PlanState
from app.songs.arrangement import read_music
from app.songs.checks import is_used_title
from app.songs.fitting import find_fitting_recipes
from app.songs.models import FailureReason, Song, Work
from app.songs.planning import (
    ERRORS_WITHOUT_A_PLAN,
    describe_room,
    find_failure_reason,
    make_song_requests,
    plan_song,
    read_recent_songs,
)
from app.songs.questions import RecordedLanguageModel
from app.songs.recipes import RecipeHints
from app.songs.schemas import RECENT_SONGS, RecentSong, SongPlan, SongRequest
from app.songs.work import end_interrupted_work

logger = logging.getLogger(__name__)

QUESTIONS_AT_THE_SAME_TIME = SONGS_OF_A_PLAN

REFUSALS = {FailureReason.ARTIST_NAME, FailureReason.HARMFUL_TEXT}


class PlanNotInWork(Exception):
    pass


@contextmanager
def open_plan(plan_id: int) -> Iterator[tuple[Session, SavedPlan]]:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        plan = session.get(SavedPlan, plan_id, with_for_update=True)

        if plan is None or plan.state is not PlanState.WORKING:
            raise PlanNotInWork

        yield session, plan


def take_plan(plan_id: int) -> None:
    with open_plan(plan_id) as (session, plan):
        end_interrupted_work(session, Work.plan_id == plan.id)


def start_question(plan_id: int, work: Work) -> int:
    with open_plan(plan_id) as (session, plan):
        work.plan_id = plan.id
        work.user_id = plan.user_id

        session.add(work)

    return work.id


def save_song(plan_id: int, number: int, song_plan: SongPlan) -> None:
    title = song_plan.listener.title

    with open_plan(plan_id) as (_, plan):
        if any(song.number == number for song in plan.songs):
            return

        if is_used_title(title, [song.title for song in plan.songs]):
            problem = f"another song of this plan already has the title {title}"

            raise WrongAnswer(problem)

        plan.songs.append(SavedPlannedSong(number=number, title=title, **read_music(song_plan)))


def close_plan(plan: SavedPlan, reasons: Sequence[FailureReason]) -> None:
    if plan.songs and REFUSALS.isdisjoint(reasons):
        plan.state = PlanState.READY
    else:
        plan.state = PlanState.FAILED
        plan.failure_reason = reasons[0]
        plan.songs = []

    plan.ended_at = datetime.now(UTC)


def end_plan(plan_id: int, reasons: Sequence[FailureReason]) -> None:
    with open_plan(plan_id) as (_, plan):
        close_plan(plan, reasons)


def select_recent_songs(user_id: int) -> sa.Select[Any]:
    names = list(RecentSong.model_fields)

    of_plans = (
        sa.select(*(getattr(SavedPlannedSong, name) for name in names), SavedPlan.created_at)
        .join(SavedPlan, SavedPlan.id == SavedPlannedSong.plan_id)
        .where(SavedPlan.user_id == user_id)
    )

    of_songs = sa.select(*(getattr(Song, name) for name in names), Song.created_at).where(
        Song.user_id == user_id, Song.title.is_not(None)
    )

    songs = sa.union_all(of_plans, of_songs).subquery()

    newest = (
        sa.select(songs)
        .ext(postgresql.distinct_on(songs.c.title))
        .order_by(songs.c.title, songs.c.created_at.desc())
        .subquery()
    )

    return (
        sa.select(*(newest.c[name] for name in names))
        .order_by(newest.c.created_at.desc(), newest.c.title)
        .limit(RECENT_SONGS)
    )


def choose_recipes(language_model: LanguageModel, plan_id: int) -> list[str]:
    with open_plan(plan_id) as (session, plan):
        room = describe_room(session, plan.user_id, plan)

    return find_fitting_recipes(language_model, room)


def make_requests(plan_id: int, fitting_recipes: Sequence[str]) -> dict[int, SongRequest]:
    with open_plan(plan_id) as (session, plan):
        planned = {song.number for song in plan.songs}
        numbers = sorted({*range(1, SONGS_OF_A_PLAN + 1)} - planned)
        recent_songs = read_recent_songs(session, select_recent_songs(plan.user_id))
        hints = RecipeHints(recent_songs, fitting_recipes)
        requests = make_song_requests(session, plan.user_id, plan, hints, len(numbers))

    return dict(zip(numbers, requests, strict=True))


def report_missing_recipes(plan_id: int, reason: FailureReason) -> None:
    details = {"plan_id": plan_id, "reason": reason}

    logger.warning("nobody chose the recipes of a plan", extra={"details": details})


def report_missing_song(plan_id: int, number: int, reason: FailureReason) -> None:
    details = {"plan_id": plan_id, "number": number, "reason": reason}

    logger.warning("a song of a plan is missing", extra={"details": details})


def plan_one_song(
    language_model: LanguageModel, plan_id: int, number: int, request: SongRequest
) -> FailureReason | None:
    try:
        plan_song(language_model, request, partial(save_song, plan_id, number))
    except (LanguageModelUnavailable, *ERRORS_WITHOUT_A_PLAN) as error:
        reason = find_failure_reason(error)

        report_missing_song(plan_id, number, reason)

        if reason in REFUSALS:
            end_plan(plan_id, [reason])

        return reason

    return None


def plan_songs(connect_planner: Connect[LanguageModel], plan_id: int) -> list[FailureReason]:
    try:
        with Session(engine) as session:
            language_model = connect_planner(session)
    except ServiceNotReady:
        return [FailureReason.UNAVAILABLE]

    recorded = RecordedLanguageModel(language_model, partial(start_question, plan_id))

    try:
        fitting_recipes = choose_recipes(recorded, plan_id)
    except (LanguageModelUnavailable, *ERRORS_WITHOUT_A_PLAN) as error:
        reason = find_failure_reason(error)

        report_missing_recipes(plan_id, reason)

        return [reason]

    requests = make_requests(plan_id, fitting_recipes)

    with ThreadPoolExecutor(QUESTIONS_AT_THE_SAME_TIME) as places:
        reasons = places.map(
            lambda number: plan_one_song(recorded, plan_id, number, requests[number]), requests
        )

    return [reason for reason in reasons if reason is not None]


def make_plan(connect_planner: Connect[LanguageModel], plan_id: int) -> None:
    try:
        take_plan(plan_id)
        end_plan(plan_id, plan_songs(connect_planner, plan_id))
    except PlanNotInWork:
        return
