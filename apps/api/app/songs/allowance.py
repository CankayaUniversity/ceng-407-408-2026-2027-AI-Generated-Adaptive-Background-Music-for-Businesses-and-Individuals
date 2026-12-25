from http import HTTPStatus

import sqlalchemy as sa
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.admin.service import find_site_choices
from app.core.config import TIME_ZONE
from app.core.errors import AppError
from app.songs.models import Song, SongState, Work, WorkKind, WorkResult
from app.songs.states import OPEN_STATES
from app.songs.work import IS_PAID_MUSIC
from app.users.models import User

SONGS_IN_LINE = 3
START_OF_DAY = sa.func.date_trunc("day", sa.func.now(), TIME_ZONE)


class SongAllowance(BaseModel):
    left_today: int
    each_day: int
    in_line: int
    in_line_at_most: int


class SongsUsedUp(AppError):
    status = HTTPStatus.CONFLICT
    code = "songs_used_up"


class LineIsFull(AppError):
    status = HTTPStatus.CONFLICT
    code = "line_is_full"


def select_saved_songs_of_today(user: User) -> sa.Select[int]:
    cost_money = sa.exists().where(Work.song_id == Song.id, IS_PAID_MUSIC)

    return sa.select(sa.func.count()).where(
        Song.user_id == user.id,
        Song.created_at >= START_OF_DAY,
        sa.or_(Song.state.not_in([SongState.FAILED, SongState.CANCELED]), cost_money),
    )


def select_deleted_songs_of_today(user: User) -> sa.Select[int]:
    return sa.select(sa.func.count()).where(
        Work.user_id == user.id,
        Work.song_id.is_(None),
        Work.kind == WorkKind.MUSIC,
        Work.asked_at >= START_OF_DAY,
        sa.or_(Work.cost > 0, Work.result == WorkResult.SUCCEEDED),
    )


def count_songs_of_today(session: Session, user: User) -> int:
    saved = select_saved_songs_of_today(user).scalar_subquery()
    deleted = select_deleted_songs_of_today(user).scalar_subquery()

    both: sa.ColumnElement[int] = saved + deleted

    return session.scalars(sa.select(both)).one()


def count_songs_in_line(session: Session, user: User) -> int:
    in_line = sa.select(sa.func.count()).where(Song.user_id == user.id, Song.state.in_(OPEN_STATES))

    return session.scalars(in_line).one()


def find_song_allowance(session: Session, user: User) -> SongAllowance:
    each_day = find_site_choices(session).songs_each_day

    return SongAllowance(
        left_today=max(each_day - count_songs_of_today(session, user), 0),
        each_day=each_day,
        in_line=count_songs_in_line(session, user),
        in_line_at_most=SONGS_IN_LINE,
    )


def check_song_allowance(session: Session, user: User) -> None:
    allowance = find_song_allowance(session, user)

    if allowance.in_line >= allowance.in_line_at_most:
        raise LineIsFull(values={"songs": str(allowance.in_line_at_most)})

    if allowance.left_today == 0:
        raise SongsUsedUp
