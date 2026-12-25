from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.schemas import Dashboard, DashboardDay
from app.core.config import TIME_ZONE
from app.core.database import count_rows
from app.player.models import Play
from app.songs.models import Song, SongState, Work, WorkResult
from app.users.models import User

ISTANBUL = ZoneInfo(TIME_ZONE)


def measure_each_day[Amount](
    session: Session,
    moment: sa.SQLColumnExpression[datetime] | sa.SQLColumnExpression[datetime | None],
    amount: sa.SQLColumnExpression[Amount],
    first_day: date,
    *conditions: sa.ColumnElement[bool],
) -> dict[date, Amount]:
    day = sa.cast(sa.func.timezone(TIME_ZONE, moment), sa.Date)
    start = datetime.combine(first_day, time.min, ISTANBUL)

    rows = session.execute(sa.select(day, amount).where(moment >= start, *conditions).group_by(day))

    return dict(rows.all())


def find_days(session: Session, number_of_days: int) -> list[DashboardDay]:
    first_day = datetime.now(ISTANBUL).date() - timedelta(days=number_of_days - 1)
    rows = sa.func.count()
    is_problem = Work.result.in_([WorkResult.FAILED, WorkResult.UNKNOWN])
    cost = sa.func.coalesce(sa.func.sum(Work.cost), Decimal(0))

    songs = measure_each_day(session, Song.ended_at, rows, first_day, Song.state == SongState.READY)
    plays = measure_each_day(session, Play.played_at, rows, first_day)
    problems = measure_each_day(session, Work.started_at, rows, first_day, is_problem)
    costs = measure_each_day(session, Work.started_at, cost, first_day)

    return [
        DashboardDay(
            day=day,
            songs=songs.get(day, 0),
            plays=plays.get(day, 0),
            problems=problems.get(day, 0),
            cost=costs.get(day, Decimal(0)),
        )
        for day in (first_day + timedelta(days=number) for number in range(number_of_days))
    ]


def make_dashboard(session: Session, number_of_days: int) -> Dashboard:
    days = find_days(session, number_of_days)

    return Dashboard(
        users=count_rows(session, sa.select(User)),
        songs=sum(day.songs for day in days),
        plays=sum(day.plays for day in days),
        problems=sum(day.problems for day in days),
        cost=sum((day.cost for day in days), Decimal(0)),
        days=days,
    )
