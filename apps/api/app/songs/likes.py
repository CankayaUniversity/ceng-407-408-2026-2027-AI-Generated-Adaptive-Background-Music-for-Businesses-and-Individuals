from collections.abc import Sequence
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.core.pages import Page, read_page
from app.songs.cards import (
    SongCard,
    find_visible_song,
    make_song_cards,
    select_visible_songs,
)
from app.songs.models import Like, Song
from app.users.models import User


def add_like(session: Session, user: User, public_id: UUID) -> None:
    song = find_visible_song(session, user, public_id)

    session.execute(
        postgresql.insert(Like).values(user_id=user.id, song_id=song.id).on_conflict_do_nothing()
    )

    session.commit()


def remove_like(session: Session, user: User, public_id: UUID) -> None:
    song_id = sa.select(Song.id).where(Song.public_id == public_id).scalar_subquery()

    removed = session.scalar(
        sa.delete(Like)
        .where(Like.user_id == user.id, Like.song_id == song_id)
        .returning(Like.song_id)
    )

    if removed is None:
        find_visible_song(session, user, public_id)

    session.commit()


def find_liked_cards(session: Session, user: User, cursor: str | None) -> Page[SongCard]:
    songs = (
        select_visible_songs(user)
        .join(Like, Like.song_id == Song.id)
        .where(Like.user_id == user.id, Song.hidden_at.is_(None))
    )

    def make_items(found: Sequence[Song]) -> list[SongCard]:
        return make_song_cards(session, found, user)

    return read_page(session, songs, (Like.created_at, Song.id), cursor, make_items)
