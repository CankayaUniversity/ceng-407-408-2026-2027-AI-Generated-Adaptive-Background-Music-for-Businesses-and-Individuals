from collections.abc import Sequence
from dataclasses import asdict

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import aliased

from app.songs.models import Like, Song
from app.suggestions.genres import find_related_genres
from app.suggestions.ranking import calculate_once
from app.suggestions.taste import Wanted
from app.suggestions.weights import (
    GENRE_WEIGHT,
    LIKES_BEFORE_TRUST,
    MOOD_WEIGHT,
    RELATED_GENRE_SHARE,
    SHARED_LIKES_WEIGHT,
    SHARED_TAGS_WEIGHT,
    TEMPO_DIFFERENCE_WITHOUT_SCORE,
    TEMPO_WEIGHT,
)

SCORE_DECIMALS = 6

type Number = float | sa.ColumnElement[float]


def measure_distance(valence: Number, texture: Number, energy: Number) -> sa.ColumnElement[float]:
    return sa.func.sqrt(
        sa.func.power(Song.valence - valence, 2)
        + sa.func.power(Song.texture - texture, 2)
        + sa.func.power(Song.energy - energy, 2)
    )


def make_table(taste: Sequence[Wanted]) -> sa.CTE:
    rows = [
        asdict(wanted) | {"related_genres": find_related_genres(wanted.genre)} for wanted in taste
    ]

    table = (
        sa.func.jsonb_to_recordset(sa.literal(rows, postgresql.JSONB))
        .table_valued(
            sa.column("weight", sa.Float),
            sa.column("song_id", sa.Integer),
            sa.column("valence", sa.Float),
            sa.column("texture", sa.Float),
            sa.column("energy", sa.Float),
            sa.column("genre", sa.String),
            sa.column("related_genres", postgresql.ARRAY(sa.String)),
            sa.column("tempo", sa.Integer),
            sa.column("tags", postgresql.ARRAY(sa.String)),
            name="wanted",
        )
        .render_derived(with_types=True)
    )

    return calculate_once(sa.select(*table.c), "taste")


def score_music(taste: sa.CTE, song_ids: sa.CTE) -> sa.CTE:
    distance = measure_distance(taste.c.valence, taste.c.texture, taste.c.energy)
    mood = sa.func.coalesce(sa.func.exp(-distance), 0.0)

    genre = sa.case(
        (Song.genre == taste.c.genre, 1.0),
        (Song.genre == sa.any_(taste.c.related_genres), RELATED_GENRE_SHARE),
        else_=0.0,
    )

    difference = sa.func.abs(Song.tempo - taste.c.tempo) / TEMPO_DIFFERENCE_WITHOUT_SCORE
    tempo = sa.func.greatest(1.0 - sa.func.coalesce(difference, 1.0), 0.0)

    score = MOOD_WEIGHT * mood + GENRE_WEIGHT * genre + TEMPO_WEIGHT * tempo

    query = (
        sa.select(Song.id.label("song_id"), sa.func.sum(taste.c.weight * score).label("score"))
        .join(song_ids, song_ids.c.id == Song.id)
        .join(taste, taste.c.song_id.is_distinct_from(Song.id))
        .group_by(Song.id)
    )

    return calculate_once(query, "music")


def score_shared_tags(taste: sa.CTE) -> sa.CTE:
    share = taste.c.weight / sa.func.cardinality(taste.c.tags)

    wanted = sa.select(
        taste.c.song_id, share.label("share"), sa.func.unnest(taste.c.tags).label("tag")
    ).subquery()

    song_tags = (
        sa.select(Song.id.label("song_id"), sa.func.unnest(Song.sound_tags).label("tag"))
        .distinct()
        .subquery()
    )

    query = (
        sa.select(
            song_tags.c.song_id, (SHARED_TAGS_WEIGHT * sa.func.sum(wanted.c.share)).label("score")
        )
        .join(wanted, wanted.c.tag == song_tags.c.tag)
        .where(wanted.c.song_id.is_distinct_from(song_tags.c.song_id))
        .group_by(song_tags.c.song_id)
    )

    return calculate_once(query, "shared_tags")


def count_shared_likes(taste: sa.CTE) -> sa.Subquery:
    wanted_like, other_like = aliased(Like), aliased(Like)

    return (
        sa.select(
            taste.c.song_id.label("wanted_id"),
            taste.c.weight,
            other_like.song_id,
            sa.func.count().label("people"),
        )
        .join(wanted_like, wanted_like.song_id == taste.c.song_id)
        .join(other_like, other_like.user_id == wanted_like.user_id)
        .where(other_like.song_id != taste.c.song_id)
        .group_by(taste.c.song_id, taste.c.weight, other_like.song_id)
        .subquery()
    )


def score_shared_likes(taste: sa.CTE) -> sa.CTE:
    shared = count_shared_likes(taste)

    likes = calculate_once(
        sa.select(Like.song_id, sa.func.count().label("people")).group_by(Like.song_id),
        "like_counts",
    )
    wanted_likes, other_likes = likes.alias(), likes.alias()

    usual_people = sa.func.sqrt(wanted_likes.c.people * other_likes.c.people)
    closeness = shared.c.people / (usual_people + LIKES_BEFORE_TRUST)

    query = (
        sa.select(
            shared.c.song_id,
            (SHARED_LIKES_WEIGHT * sa.func.sum(shared.c.weight * closeness)).label("score"),
        )
        .join(wanted_likes, wanted_likes.c.song_id == shared.c.wanted_id)
        .join(other_likes, other_likes.c.song_id == shared.c.song_id)
        .group_by(shared.c.song_id)
    )

    return calculate_once(query, "shared_likes")


def score_songs(songs: sa.Select[Song], wanted: Sequence[Wanted]) -> sa.CTE:
    taste = make_table(wanted)
    song_ids = calculate_once(songs.with_only_columns(Song.id), "song_ids")

    music = score_music(taste, song_ids)
    shared_tags = score_shared_tags(taste)
    shared_likes = score_shared_likes(taste)

    score = (
        music.c.score
        + sa.func.coalesce(shared_tags.c.score, 0.0)
        + sa.func.coalesce(shared_likes.c.score, 0.0)
    )

    query = (
        sa.select(
            music.c.song_id,
            sa.func.round(sa.cast(score, sa.Numeric), SCORE_DECIMALS).label("score"),
        )
        .outerjoin(shared_tags, shared_tags.c.song_id == music.c.song_id)
        .outerjoin(shared_likes, shared_likes.c.song_id == music.c.song_id)
    )

    return calculate_once(query, "scores")
