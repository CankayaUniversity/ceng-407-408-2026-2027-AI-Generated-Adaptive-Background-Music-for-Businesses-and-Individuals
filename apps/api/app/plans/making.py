from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from functools import partial
from pathlib import Path
from typing import Any

import sqlalchemy as sa
from pydantic import TypeAdapter
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.service import ServiceNotReady
from app.clients.language_model import LanguageModel, LanguageModelUnavailable
from app.core.database import Connect, engine
from app.plans.models import SavedPlan, SavedPlannedSong
from app.plans.schemas import PlanState, SongIdeas, SongIdeasAnswer
from app.songs.arrangement import read_music
from app.songs.models import FailureReason, Song, Work, WorkError
from app.songs.planning import (
    ERRORS_WITHOUT_A_PLAN,
    PlanningWork,
    find_failure_reason,
    make_song_request,
    plan_songs,
    read_recent_songs,
)
from app.songs.questions import RecordedLanguageModel
from app.songs.schemas import RECENT_SONGS, RecentSong, Refusal, SongRequest
from app.songs.work import end_work

PROMPT_PATH = Path(__file__).parent / "prompt.txt"
IDEAS_ANSWER: TypeAdapter[SongIdeas | Refusal] = TypeAdapter(SongIdeasAnswer)

FIVE_SONGS = PlanningWork(PROMPT_PATH, IDEAS_ANSWER, lambda plan: plan.songs)


class PlanNotInWork(Exception):
    pass


@contextmanager
def open_plan(plan_id: int) -> Iterator[tuple[Session, SavedPlan]]:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        plan = session.get(SavedPlan, plan_id, with_for_update=True)

        if plan is None or plan.state is not PlanState.WORKING:
            raise PlanNotInWork

        yield session, plan


def end_interrupted_question(session: Session, plan: SavedPlan) -> None:
    last_work = session.get(Work, plan.last_work_id) if plan.last_work_id else None

    if last_work is not None and last_work.ended_at is None:
        end_work(last_work, WorkError.INTERRUPTED)


def take_plan(plan_id: int) -> SavedPlan:
    with open_plan(plan_id) as (session, plan):
        end_interrupted_question(session, plan)

    return plan


def start_question(plan_id: int, work: Work) -> int:
    with open_plan(plan_id) as (session, plan):
        work.user_id = plan.user_id

        session.add(work)
        session.flush()

        plan.last_work_id = work.id

    return work.id


def fail_plan(plan: SavedPlan, reason: FailureReason) -> None:
    plan.state = PlanState.FAILED
    plan.failure_reason = reason
    plan.ended_at = datetime.now(UTC)


def end_without_songs(plan_id: int, reason: FailureReason) -> None:
    with open_plan(plan_id) as (_, plan):
        fail_plan(plan, reason)


def save_ideas(plan_id: int, ideas: SongIdeas) -> None:
    with open_plan(plan_id) as (_, plan):
        plan.state = PlanState.READY
        plan.ended_at = datetime.now(UTC)

        plan.songs = [
            SavedPlannedSong(number=number, title=idea.listener.title, **read_music(idea))
            for number, idea in enumerate(ideas.songs, start=1)
        ]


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


def make_request(plan: SavedPlan) -> SongRequest:
    with Session(engine) as session:
        recent_songs = read_recent_songs(session, select_recent_songs(plan.user_id))

        return make_song_request(session, plan.user_id, plan, recent_songs)


def find_ideas(connect_planner: Connect[LanguageModel], plan: SavedPlan) -> SongIdeas:
    with Session(engine) as session:
        language_model = connect_planner(session)

    recorded = RecordedLanguageModel(language_model, partial(start_question, plan.id))

    return plan_songs(recorded, FIVE_SONGS, make_request(plan))


def make_plan(connect_planner: Connect[LanguageModel], plan_id: int) -> None:
    try:
        plan = take_plan(plan_id)

        try:
            ideas = find_ideas(connect_planner, plan)
        except ServiceNotReady, LanguageModelUnavailable:
            end_without_songs(plan_id, FailureReason.UNAVAILABLE)
        except ERRORS_WITHOUT_A_PLAN as error:
            end_without_songs(plan_id, find_failure_reason(error))
        else:
            save_ideas(plan_id, ideas)
    except PlanNotInWork:
        return
