import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.providers import connect_song_planner
from app.core.database import engine
from app.core.queue import CARE_CRON, Queue, has_open_task, queue
from app.plans.making import PlanNotInWork, close_plan, make_plan, open_plan
from app.plans.models import SavedPlan
from app.plans.schemas import PlanState
from app.songs.models import FailureReason, Work
from app.songs.work import end_interrupted_work


@queue.task(queue=Queue.TEXT)
def make_waiting_plan(*, plan_id: int) -> None:
    make_plan(connect_song_planner, plan_id)


def end_lost_plan(plan_id: int) -> None:
    try:
        with open_plan(plan_id) as (session, plan):
            if has_open_task(session, make_waiting_plan.name, plan_id=plan_id):
                return

            end_interrupted_work(session, Work.plan_id == plan.id)
            close_plan(plan, [FailureReason.OTHER])
    except PlanNotInWork:
        return


@queue.periodic(cron=CARE_CRON)
@queue.task(queue=Queue.CARE, queueing_lock="take_care_of_plans")
def take_care_of_plans(timestamp: int) -> None:
    del timestamp

    working = sa.select(SavedPlan.id).where(SavedPlan.state == PlanState.WORKING)

    with Session(engine) as session:
        plan_ids = session.scalars(working).all()

    for plan_id in plan_ids:
        end_lost_plan(plan_id)
