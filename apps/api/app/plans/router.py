from http import HTTPStatus
from uuid import UUID

from fastapi import APIRouter

from app.auth.access import SignedIn
from app.core.database import DatabaseSession
from app.plans import service
from app.plans.schemas import ChosenSong, NewPlan, Plan
from app.songs.statuses import SongStatus

router = APIRouter(prefix="/api/plans")


@router.post("", status_code=HTTPStatus.ACCEPTED)
def create_plan(user: SignedIn, body: NewPlan, session: DatabaseSession) -> Plan:
    return service.start_plan(session, user, body)


@router.get("/{plan_id}")
def read_plan(user: SignedIn, plan_id: UUID, session: DatabaseSession) -> Plan:
    return service.show_plan(session, service.find_plan(session, user, plan_id), user)


@router.post("/{plan_id}/songs/{number}", status_code=HTTPStatus.ACCEPTED)
def make_planned_song(
    user: SignedIn, plan_id: UUID, number: int, body: ChosenSong, session: DatabaseSession
) -> SongStatus:
    return service.add_chosen_song(session, user, plan_id, number, body)
