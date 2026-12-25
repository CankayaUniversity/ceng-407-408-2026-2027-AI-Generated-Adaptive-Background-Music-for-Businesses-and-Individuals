from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.playlists.schemas import MOST_SONGS
from app.songs.models import Song
from app.songs.schemas import Visibility
from app.users.models import User


class Playlist(Base):
    __tablename__ = "playlists"

    __table_args__ = (sa.Index(None, "user_id", "created_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"))
    first_maker_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(User.id, ondelete="SET NULL"), index=True
    )

    title: Mapped[str]
    search_title: Mapped[str] = mapped_column(
        sa.Computed("search_form(title::text)", persisted=True), deferred=True
    )
    description: Mapped[str]
    visibility: Mapped[Visibility] = mapped_column(default=Visibility.PRIVATE)

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    hidden_at: Mapped[datetime | None]
    deleted_at: Mapped[datetime | None]


class PlaylistSong(Base):
    __tablename__ = "playlist_songs"

    __table_args__ = (
        sa.UniqueConstraint("playlist_id", "position"),
        sa.CheckConstraint(f"position BETWEEN 0 AND {MOST_SONGS - 1}", name="position"),
    )

    playlist_id: Mapped[int] = mapped_column(
        sa.ForeignKey(Playlist.id, ondelete="CASCADE"), primary_key=True
    )
    song_id: Mapped[int] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="CASCADE"), primary_key=True, index=True
    )

    position: Mapped[int]


class PlaylistSave(Base):
    __tablename__ = "playlist_saves"

    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), primary_key=True
    )
    playlist_id: Mapped[int] = mapped_column(
        sa.ForeignKey(Playlist.id, ondelete="CASCADE"), primary_key=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
