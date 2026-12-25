from dataclasses import dataclass
from datetime import timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.moods.schemas import Scores
from app.player.models import Play
from app.songs.models import Like, Song
from app.songs.schemas import Genre
from app.suggestions.weights import (
    CHOSEN_STYLES_WEIGHT,
    LAST_MOOD_WEIGHT,
    LIKED_SONG_WEIGHT,
    MOST_WEIGHT_OF_PLAYS,
    PERIOD_OF_PLAYS,
    PLAY_WEIGHT,
    SONGS_IN_A_TASTE,
    TIME_UNTIL_A_PLAY_COUNTS_HALF,
)
from app.users.models import User
from app.users.styles import find_genres


@dataclass(frozen=True)
class Wanted:
    weight: float

    song_id: int | None = None
    valence: float | None = None
    texture: float | None = None
    energy: float | None = None
    genre: Genre | None = None
    tempo: int | None = None
    tags: list[str] | None = None


def want_song(song: Song, weight: float) -> Wanted:
    return Wanted(
        weight=weight,
        song_id=song.id,
        valence=song.valence,
        texture=song.texture,
        energy=song.energy,
        genre=song.genre,
        tempo=song.tempo,
        tags=song.sound_tags,
    )


def want_mood(mood: Scores, weight: float) -> Wanted:
    return Wanted(weight=weight, valence=mood.valence, texture=mood.texture, energy=mood.energy)


def is_play_since(user: User, period: timedelta) -> sa.ColumnElement[bool]:
    return sa.and_(Play.user_id == user.id, Play.played_at > sa.func.now() - period)


def select_liked_songs(user: User) -> sa.Select[int, float]:
    return sa.select(Like.song_id, sa.literal(LIKED_SONG_WEIGHT).label("weight")).where(
        Like.user_id == user.id
    )


def select_played_songs(user: User) -> sa.Select[int, float]:
    seconds = sa.extract("epoch", sa.func.now() - Play.played_at)
    halvings = seconds / TIME_UNTIL_A_PLAY_COUNTS_HALF.total_seconds()
    weight = sa.func.sum(PLAY_WEIGHT * sa.func.power(0.5, halvings))

    return (
        sa.select(Play.song_id, sa.func.least(weight, MOST_WEIGHT_OF_PLAYS).label("weight"))
        .where(is_play_since(user, PERIOD_OF_PLAYS))
        .group_by(Play.song_id)
    )


def find_wanted_songs(session: Session, user: User) -> list[Wanted]:
    actions = sa.union_all(select_liked_songs(user), select_played_songs(user)).subquery()
    weight = sa.func.sum(actions.c.weight)

    strongest_first = (
        sa.select(Song, weight)
        .join(actions, actions.c.song_id == Song.id)
        .group_by(Song.id)
        .order_by(weight.desc(), Song.id.desc())
        .limit(SONGS_IN_A_TASTE)
    )

    return [want_song(song, value) for song, value in session.execute(strongest_first)]


def find_wanted_genres(user: User) -> list[Wanted]:
    genres = find_genres(style.slug for style in user.styles)

    return [Wanted(weight=CHOSEN_STYLES_WEIGHT / len(genres), genre=genre) for genre in genres]


def find_taste(session: Session, user: User, last_mood: Scores | None) -> list[Wanted]:
    moods = [] if last_mood is None else [want_mood(last_mood, LAST_MOOD_WEIGHT)]

    return [*find_wanted_songs(session, user), *moods, *find_wanted_genres(user)]
