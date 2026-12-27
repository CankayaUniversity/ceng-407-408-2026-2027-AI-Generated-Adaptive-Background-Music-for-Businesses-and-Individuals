from datetime import timedelta
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import AppError, NotFound
from app.core.limits import Limit, count_attempt
from app.core.queue import add_task
from app.plans.models import SavedPlan, SavedPlannedSong
from app.plans.schemas import SONGS_OF_A_PLAN, ChosenSong, NewPlan, Plan, PlannedSong
from app.plans.tasks import make_waiting_plan
from app.songs.models import Song, SongState, copy_wishes
from app.songs.service import add_song, find_song_of_request, find_song_status
from app.songs.statuses import SongStatus, make_song_statuses
from app.users.models import User
from app.users.service import lock_person

PLANS_OF_A_PERSON = Limit(name="plans", attempts=20, period=timedelta(hours=1))

STATES_TO_MAKE_AGAIN = {SongState.FAILED, SongState.CANCELED, SongState.NEEDS_REVIEW}


class SongAlreadyChosen(AppError):
    status = HTTPStatus.CONFLICT
    code = "song_already_chosen"


def find_statuses(session: Session, plan: SavedPlan, user: User) -> dict[int, SongStatus]:
    song_ids = [planned.song_id for planned in plan.songs if planned.song_id is not None]

    if not song_ids:
        return {}

    songs = session.scalars(sa.select(Song).where(Song.id.in_(song_ids))).all()
    statuses = make_song_statuses(session, songs, user)

    return {song.id: status for song, status in zip(songs, statuses, strict=True)}


def show_plan(session: Session, plan: SavedPlan, user: User) -> Plan:
    statuses = find_statuses(session, plan, user)

    return Plan(
        id=plan.public_id,
        state=plan.state,
        failure=plan.failure_reason,
        wish=plan.wish,
        mood_name=plan.mood_name,
        summary=plan.summary,
        tags=plan.tags,
        instrumental=plan.instrumental,
        length_ms=plan.length_ms,
        created_at=plan.created_at,
        valence=plan.valence,
        texture=plan.texture,
        energy=plan.energy,
        songs=[
            PlannedSong(
                number=planned.number,
                title=planned.title,
                description=planned.description,
                genre=planned.genre,
                tempo=planned.tempo,
                tags=planned.sound_tags,
                status=None if planned.song_id is None else statuses.get(planned.song_id),
            )
            for planned in plan.songs
        ],
    )


def start_plan(session: Session, user: User, new_plan: NewPlan) -> Plan:
    count_attempt(PLANS_OF_A_PERSON, str(user.public_id))

    plan = SavedPlan(**new_plan.model_dump(), user_id=user.id, title_language=user.language)

    session.add(plan)
    session.flush()

    add_task(session, make_waiting_plan, plan_id=plan.id)

    session.commit()

    return show_plan(session, plan, user)


def find_plan(session: Session, user: User, public_id: UUID) -> SavedPlan:
    plan = session.scalar(
        sa.select(SavedPlan).where(SavedPlan.user_id == user.id, SavedPlan.public_id == public_id)
    )

    if plan is None:
        raise NotFound

    return plan


def find_planned_song(session: Session, plan: SavedPlan, number: int) -> SavedPlannedSong:
    if number not in range(1, SONGS_OF_A_PLAN + 1):
        raise NotFound

    planned = session.get(SavedPlannedSong, (plan.id, number))

    if planned is None:
        raise NotFound

    return planned


def make_chosen_song(plan: SavedPlan, planned: SavedPlannedSong, chosen: ChosenSong) -> Song:
    title = chosen.title or planned.title
    wishes = copy_wishes(plan)

    if chosen.description not in (None, planned.description):
        return Song(
            **(wishes | {"wish": chosen.description}), request_id=chosen.request_id, title=title
        )

    return Song(
        **wishes,
        request_id=chosen.request_id,
        title=title,
        description=planned.description,
        genre=planned.genre,
        tempo=planned.tempo,
        sound_tags=planned.sound_tags,
        prompt=planned.prompt,
    )


def check_song_can_be_made(session: Session, planned: SavedPlannedSong) -> None:
    song = None if planned.song_id is None else session.get(Song, planned.song_id)

    if song is not None and song.state not in STATES_TO_MAKE_AGAIN:
        raise SongAlreadyChosen


def add_chosen_song(
    session: Session, user: User, plan_id: UUID, number: int, chosen: ChosenSong
) -> SongStatus:
    lock_person(session, user.id)

    plan = find_plan(session, user, plan_id)
    planned = find_planned_song(session, plan, number)

    if find_song_of_request(session, user, chosen.request_id) is None:
        check_song_can_be_made(session, planned)

    song = add_song(session, user, make_chosen_song(plan, planned, chosen))

    planned.song_id = max(song.id, planned.song_id or song.id)

    session.commit()

    return find_song_status(session, user, song.public_id)
