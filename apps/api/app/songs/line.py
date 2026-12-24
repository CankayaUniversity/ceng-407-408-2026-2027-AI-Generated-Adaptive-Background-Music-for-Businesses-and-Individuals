from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.lock import LOCKED_SONGS
from app.songs.models import Song, SongState

SONGS_FOR_THE_USUAL_TIME = 20


def count_taken_places(session: Session) -> int:
    locked_songs = sa.select(LOCKED_SONGS.subquery().c.song_id)

    taken = sa.select(sa.func.count()).where(
        sa.or_(Song.state == SongState.WORKING, Song.id.in_(locked_songs))
    )

    return session.scalars(taken).one()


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

    waiting = sa.select(sa.func.count()).where(Song.state == SongState.WAITING, Song.id <= song.id)

    return session.scalars(waiting).one()


def find_usual_seconds(session: Session) -> int | None:
    last_songs = (
        sa.select(sa.extract("epoch", Song.ended_at - Song.started_at).label("seconds"))
        .where(Song.state == SongState.READY)
        .order_by(Song.ended_at.desc())
        .limit(SONGS_FOR_THE_USUAL_TIME)
        .subquery()
    )

    middle = sa.func.percentile_cont(0.5).within_group(last_songs.c.seconds)

    seconds = session.scalar(sa.select(middle))

    return None if seconds is None else round(seconds)
