from collections.abc import Sequence
from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.lock import LOCKED_SONGS
from app.songs.models import Song, SongState

SONGS_FOR_THE_USUAL_TIME = 20


def select_taken_places() -> sa.Subquery:
    songs_in_work = sa.select(Song.id).where(Song.state == SongState.WORKING)
    locked_songs = sa.select(LOCKED_SONGS.subquery().c.song_id)

    return sa.union(songs_in_work, locked_songs).subquery()


def count_taken_places(session: Session) -> int:
    return session.scalars(sa.select(sa.func.count()).select_from(select_taken_places())).one()


def find_starts_of_taken_places(session: Session) -> Sequence[datetime | None]:
    taken = select_taken_places()

    starts = (
        sa.select(Song.started_at)
        .select_from(taken.outerjoin(Song, Song.id == taken.c.id))
        .order_by(Song.started_at.asc().nulls_last())
    )

    return session.scalars(starts).all()


def lock_waiting_songs(session: Session, most: int | None = None) -> Sequence[Song]:
    waiting = (
        sa.select(Song)
        .where(Song.state == SongState.WAITING)
        .order_by(Song.id)
        .limit(most)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    return session.scalars(waiting).all()


def find_place_in_line(session: Session, song: Song) -> int | None:
    if song.state is not SongState.WAITING:
        return None

    songs_before = sa.select(sa.func.count()).where(
        Song.state == SongState.WAITING, Song.id < song.id
    )

    return session.scalars(songs_before).one() + 1


def find_usual_seconds(session: Session, length_ms: int) -> int | None:
    last_songs = (
        sa.select(sa.extract("epoch", Song.ended_at - Song.started_at).label("seconds"))
        .where(
            Song.state == SongState.READY,
            Song.length_ms.between(length_ms * 2 // 3, length_ms * 3 // 2),
        )
        .order_by(Song.ended_at.desc())
        .limit(SONGS_FOR_THE_USUAL_TIME)
        .subquery()
    )

    middle = sa.func.percentile_cont(0.5).within_group(last_songs.c.seconds)

    seconds = session.scalar(sa.select(middle))

    return None if seconds is None else round(seconds)
