from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.notifications.schemas import NotificationKind
from app.songs.models import Song
from app.users.models import User


class Notification(Base):
    __tablename__ = "notifications"

    __table_args__ = (
        sa.Index(None, "user_id", "created_at"),
        sa.CheckConstraint(
            "kind NOT IN ('song_ready', 'song_failed') OR song_id IS NOT NULL",
            name="news_of_a_song_has_a_song",
        ),
        sa.CheckConstraint(
            "(song_id IS NULL) = (song_title IS NULL)"
            " OR (kind = 'song_failed' AND song_id IS NOT NULL)",
            name="only_a_failed_song_has_no_title",
        ),
        sa.CheckConstraint(
            "kind NOT IN ('new_follower', 'playlist_copied') OR person_id IS NOT NULL",
            name="news_of_a_person_has_a_person",
        ),
        sa.CheckConstraint(
            "kind <> 'playlist_copied' OR playlist_public_id IS NOT NULL",
            name="news_of_a_copy_has_a_playlist",
        ),
        sa.CheckConstraint(
            "kind NOT IN ('content_hidden', 'content_shown')"
            " OR num_nonnulls(song_id, playlist_public_id) = 1",
            name="news_of_content_has_content",
        ),
        sa.CheckConstraint(
            "(playlist_public_id IS NULL) = (playlist_title IS NULL)",
            name="playlist_is_complete",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"))

    kind: Mapped[NotificationKind]
    is_read: Mapped[bool] = mapped_column(default=False)

    person_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), index=True
    )
    song_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="CASCADE"), index=True
    )
    song_title: Mapped[str | None]
    playlist_public_id: Mapped[UUID | None]
    playlist_title: Mapped[str | None]

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
