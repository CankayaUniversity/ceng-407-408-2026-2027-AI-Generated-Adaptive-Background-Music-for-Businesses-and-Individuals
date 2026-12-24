from decimal import ROUND_UP, Decimal

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.service import lock_monthly_budget
from app.core.config import TIME_ZONE
from app.songs.models import COST_DECIMALS, Work

SMALLEST_COST = Decimal(1).scaleb(-COST_DECIMALS)


def round_cost(price: Decimal) -> Decimal:
    return price.quantize(SMALLEST_COST, rounding=ROUND_UP)


def find_costs_of_this_month(session: Session) -> Decimal:
    start_of_month = sa.func.date_trunc("month", sa.func.now(), TIME_ZONE)

    costs = sa.select(sa.func.coalesce(sa.func.sum(Work.cost), Decimal(0))).where(
        Work.started_at >= start_of_month
    )

    return session.scalars(costs).one()


def fits_in_budget(session: Session, cost: Decimal) -> bool:
    budget = lock_monthly_budget(session)

    if budget is None:
        return False

    return find_costs_of_this_month(session) + cost <= budget
