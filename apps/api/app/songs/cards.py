from collections.abc import Collection, Sequence
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.core.schemas import Named
from app.moods.schemas import Scores
from app.songs.models import Like, Song, SongState
from app.songs.schemas import Genre, Visibility
from app.users.models import User
from app.users.schemas import Maker
from app.users.service import find_makers


class CoverSong(Scores):
    id: UUID
    genre: Genre


class SongCard(CoverSong):
    title: str
    maker: Maker
    length_ms: int
    visibility: Visibility
    is_mine: bool
    is_liked: bool


def find_liked_songs(session: Session, viewer: User | None, song_ids: Collection[int]) -> set[int]:
    if viewer is None:
        return set()

    return set(
        session.scalars(
            sa.select(Like.song_id).where(Like.user_id == viewer.id, Like.song_id.in_(song_ids))
        )
    )


def make_song_cards(session: Session, songs: Sequence[Song], viewer: User | None) -> list[SongCard]:
    makers = find_makers(session, {song.user_id for song in songs})
    liked_songs = find_liked_songs(session, viewer, {song.id for song in songs})

    return [
        SongCard.model_validate(
            {
                "id": song.public_id,
                "title": song.title,
                "maker": makers[song.user_id],
                "genre": song.genre,
                "length_ms": song.real_length_ms,
                "visibility": song.visibility,
                "is_mine": viewer is not None and song.user_id == viewer.id,
                "is_liked": song.id in liked_songs,
                "valence": song.valence,
                "texture": song.texture,
                "energy": song.energy,
            }
        )
        for song in songs
    ]


def find_named_songs(session: Session, song_ids: Collection[int | None]) -> dict[int, Named]:
    songs = session.scalars(sa.select(Song).where(Song.id.in_(song_ids)))

    return {song.id: Named(id=song.public_id, title=song.title) for song in songs}


def find_public_ids(session: Session, song_ids: Collection[int | None]) -> dict[int | None, UUID]:
    songs = session.execute(sa.select(Song.id, Song.public_id).where(Song.id.in_(song_ids)))

    return {song.id: song.public_id for song in songs}


def is_own_song(viewer: User | None) -> sa.ColumnElement[bool]:
    return sa.false() if viewer is None else Song.user_id == viewer.id


def is_free_to_show() -> sa.ColumnElement[bool]:
    return sa.and_(Song.hidden_at.is_(None), User.block_reason.is_(None))


def select_songs_with_maker() -> sa.Select[Song]:
    return sa.select(Song).join(User, User.id == Song.user_id).where(Song.state == SongState.READY)


def select_listed_songs(viewer: User | None) -> sa.Select[Song]:
    is_listed = sa.or_(is_own_song(viewer), Song.visibility == Visibility.PUBLIC)

    return select_songs_with_maker().where(is_listed, is_free_to_show())


def select_visible_songs(viewer: User | None) -> sa.Select[Song]:
    is_shared = Song.visibility.in_([Visibility.UNLISTED, Visibility.PUBLIC])

    return select_songs_with_maker().where(
        sa.or_(is_own_song(viewer), sa.and_(is_shared, is_free_to_show()))
    )


def find_visible_song(session: Session, viewer: User | None, public_id: UUID) -> Song:
    song = session.scalar(select_visible_songs(viewer).where(Song.public_id == public_id))

    if song is None:
        raise NotFound

    return song
