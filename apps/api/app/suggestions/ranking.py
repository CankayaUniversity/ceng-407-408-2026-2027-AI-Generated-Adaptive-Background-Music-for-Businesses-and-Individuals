from datetime import timedelta

import sqlalchemy as sa

from app.player.models import Play
from app.songs.models import Like, Song

ROWS_IN_FRONT = 10
SONGS_OF_ONE_MAKER_IN_FRONT = 3
PERIOD_OF_POPULARITY = timedelta(days=30)

type Order = tuple[sa.SQLColumnExpression[object], ...]


def calculate_once[*Columns](query: sa.Select[*Columns], name: str) -> sa.CTE:
    return query.cte(name).prefix_with("MATERIALIZED")


def count_recent_listeners() -> sa.CTE:
    start = sa.func.now() - PERIOD_OF_POPULARITY

    people = sa.union(
        sa.select(Like.song_id, Like.user_id).where(Like.created_at > start),
        sa.select(Play.song_id, Play.user_id).where(Play.played_at > start),
    ).subquery()

    query = sa.select(people.c.song_id, sa.func.count().label("people")).group_by(people.c.song_id)

    return calculate_once(query, "recent_listeners")


def select_best_songs(songs: sa.Select[Song], best_first: Order, rows: int) -> sa.Select[Song]:
    ranked = songs.with_only_columns(
        Song.id,
        sa.func.row_number().over(order_by=best_first).label("place"),
        sa.func.row_number()
        .over(partition_by=Song.user_id, order_by=best_first)
        .label("place_of_maker"),
    ).subquery()

    fits_in_front = ranked.c.place_of_maker <= SONGS_OF_ONE_MAKER_IN_FRONT
    place_in_front = sa.func.row_number().over(partition_by=fits_in_front, order_by=ranked.c.place)

    arranged = sa.select(
        ranked.c.id,
        ranked.c.place,
        sa.and_(fits_in_front, place_in_front <= ROWS_IN_FRONT).label("is_in_front"),
    ).subquery()

    return (
        sa.select(Song)
        .join(arranged, arranged.c.id == Song.id)
        .order_by(arranged.c.is_in_front.desc(), arranged.c.place)
        .limit(rows)
    )


def select_popular_songs(
    songs: sa.Select[Song], rows: int, *, more_important: Order = ()
) -> sa.Select[Song]:
    listeners = count_recent_listeners()
    people = sa.func.coalesce(listeners.c.people, 0)

    return select_best_songs(
        songs.outerjoin(listeners, listeners.c.song_id == Song.id),
        (*more_important, people.desc(), Song.id.desc()),
        rows,
    )


def select_songs_with_best_score(
    songs: sa.Select[Song], scores: sa.CTE, rows: int
) -> sa.Select[Song]:
    score = sa.func.coalesce(scores.c.score, 0)

    return select_popular_songs(
        songs.outerjoin(scores, scores.c.song_id == Song.id), rows, more_important=(score.desc(),)
    )
