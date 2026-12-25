from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.playlists.cards import select_listed_playlists
from app.playlists.contents import is_shown_in_playlist
from app.playlists.models import Playlist, PlaylistSave, PlaylistSong
from app.songs.cards import select_listed_songs, select_visible_songs
from app.songs.models import Song
from app.songs.schemas import Genre
from app.suggestions.ranking import PERIOD_OF_POPULARITY, select_popular_songs
from app.users.models import Follow, User
from app.users.people import select_people

ROWS_ON_EXPLORE = 20


def find_popular_songs(session: Session, genre: Genre | None) -> Sequence[Song]:
    songs = select_listed_songs(None)
    wanted = songs if genre is None else songs.where(Song.genre == genre)

    return session.scalars(select_popular_songs(wanted, ROWS_ON_EXPLORE)).all()


def has_songs_for_everyone() -> sa.ColumnElement[bool]:
    return (
        select_visible_songs(None)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .where(PlaylistSong.playlist_id == Playlist.id, is_shown_in_playlist(None))
        .correlate(Playlist)
        .exists()
    )


def find_popular_playlists(session: Session) -> Sequence[Playlist]:
    saves = (
        sa.select(PlaylistSave.playlist_id, sa.func.count().label("people"))
        .where(PlaylistSave.created_at > sa.func.now() - PERIOD_OF_POPULARITY)
        .group_by(PlaylistSave.playlist_id)
        .subquery()
    )

    return session.scalars(
        select_listed_playlists(None)
        .outerjoin(saves, saves.c.playlist_id == Playlist.id)
        .where(has_songs_for_everyone())
        .order_by(sa.func.coalesce(saves.c.people, 0).desc(), Playlist.id.desc())
        .limit(ROWS_ON_EXPLORE)
    ).all()


def find_popular_people(session: Session) -> Sequence[User]:
    makers = select_listed_songs(None).with_only_columns(Song.user_id)

    followers = (
        sa.select(sa.func.count())
        .select_from(Follow)
        .where(Follow.followed_id == User.id)
        .scalar_subquery()
    )

    return session.scalars(
        select_people()
        .where(User.id.in_(makers))
        .order_by(followers.desc(), User.id.desc())
        .limit(ROWS_ON_EXPLORE)
    ).all()
