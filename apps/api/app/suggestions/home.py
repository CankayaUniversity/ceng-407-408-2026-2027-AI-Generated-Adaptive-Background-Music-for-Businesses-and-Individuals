from collections.abc import Sequence
from datetime import timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.moods.schemas import Scores
from app.moods.service import find_last_mood
from app.player.models import Play
from app.songs.cards import SongCard, make_song_cards, select_listed_songs
from app.songs.models import Song
from app.suggestions.ranking import (
    select_best_songs,
    select_popular_songs,
    select_songs_with_best_score,
)
from app.suggestions.schemas import Home
from app.suggestions.similarity import score_songs
from app.suggestions.taste import find_taste, is_play_since
from app.users.models import Follow, User

ROWS_ON_HOME = 10
TIME_WITHOUT_THE_SAME_SONG = timedelta(days=1)

type Songs = Sequence[Song]


def list_songs_made_for(session: Session, user: User, last_mood: Scores | None) -> Songs:
    just_played = sa.select(Play.song_id).where(is_play_since(user, TIME_WITHOUT_THE_SAME_SONG))

    songs = select_listed_songs(None).where(Song.user_id != user.id, Song.id.not_in(just_played))
    taste = find_taste(session, user, last_mood)

    if not taste:
        return session.scalars(select_popular_songs(songs, ROWS_ON_HOME)).all()

    scores = score_songs(songs, taste)

    return session.scalars(select_songs_with_best_score(songs, scores, ROWS_ON_HOME)).all()


def list_songs_of_followed_people(session: Session, user: User) -> Songs:
    songs = (
        select_listed_songs(None)
        .join(Follow, Follow.followed_id == Song.user_id)
        .where(Follow.follower_id == user.id)
    )
    newest_first = (Song.ended_at.desc(), Song.id.desc())

    return session.scalars(select_best_songs(songs, newest_first, ROWS_ON_HOME)).all()


def list_recently_played_songs(session: Session, user: User) -> Songs:
    last_plays = (
        sa.select(Play.song_id, sa.func.max(Play.played_at).label("played_at"))
        .where(Play.user_id == user.id)
        .group_by(Play.song_id)
        .subquery()
    )

    newest_first = (
        select_listed_songs(user)
        .join(last_plays, last_plays.c.song_id == Song.id)
        .order_by(last_plays.c.played_at.desc(), Song.id.desc())
    )

    return session.scalars(newest_first.limit(ROWS_ON_HOME)).all()


def list_newest_own_songs(session: Session, user: User) -> Songs:
    newest_first = (
        select_listed_songs(user)
        .where(Song.user_id == user.id)
        .order_by(Song.ended_at.desc(), Song.id.desc())
    )

    return session.scalars(newest_first.limit(ROWS_ON_HOME)).all()


def list_popular_songs(session: Session) -> Songs:
    return session.scalars(select_popular_songs(select_listed_songs(None), ROWS_ON_HOME)).all()


def make_cards_of_lists(session: Session, user: User, *lists: Songs) -> list[list[SongCard]]:
    songs = {song.id: song for songs in lists for song in songs}
    cards = make_song_cards(session, list(songs.values()), user)
    card_of_song = dict(zip(songs, cards, strict=True))

    return [[card_of_song[song.id] for song in songs] for songs in lists]


def read_home(session: Session, user: User) -> Home:
    last_mood = find_last_mood(session, user)

    made_for_you, from_people_you_follow, recently_played, your_songs, popular_songs = (
        make_cards_of_lists(
            session,
            user,
            list_songs_made_for(session, user, last_mood),
            list_songs_of_followed_people(session, user),
            list_recently_played_songs(session, user),
            list_newest_own_songs(session, user),
            list_popular_songs(session),
        )
    )

    return Home(
        last_mood=last_mood,
        made_for_you=made_for_you,
        from_people_you_follow=from_people_you_follow,
        recently_played=recently_played,
        your_songs=your_songs,
        popular_songs=popular_songs,
    )
