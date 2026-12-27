from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.reports.schemas import ReportDecision, ReportKind, ReportReason
from app.songs.models import Song
from app.users.models import User


def allow_one_open_report(target: str) -> sa.Index:
    return sa.Index(
        f"uq_reports_open_{target}",
        "reporter_id",
        target,
        unique=True,
        postgresql_where=sa.text("decided_at IS NULL"),
    )


class Report(Base):
    __tablename__ = "reports"

    __table_args__ = (
        sa.CheckConstraint("(kind = 'song') = (song_id IS NOT NULL)", name="song_fits_the_kind"),
        sa.CheckConstraint("(song_id IS NULL) = (song_title IS NULL)", name="song_is_complete"),
        sa.CheckConstraint(
            "(kind = 'playlist') = (playlist_public_id IS NOT NULL)",
            name="playlist_fits_the_kind",
        ),
        sa.CheckConstraint(
            "(playlist_public_id IS NULL) = (playlist_title IS NULL)",
            name="playlist_is_complete",
        ),
        sa.CheckConstraint(
            "(kind = 'person') = (person_id IS NOT NULL)", name="person_fits_the_kind"
        ),
        sa.CheckConstraint("kind <> 'question' OR words <> ''", name="question_has_words"),
        sa.CheckConstraint(
            "decision <> 'hide' OR kind <> 'question'", name="question_is_never_hidden"
        ),
        sa.CheckConstraint(
            "decision <> 'show' OR kind IN ('song', 'playlist')", name="only_content_is_shown"
        ),
        sa.CheckConstraint(
            "(decision IS NULL) = (decided_at IS NULL)", name="only_decided_has_a_time"
        ),
        allow_one_open_report("song_id"),
        allow_one_open_report("playlist_public_id"),
        allow_one_open_report("person_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    reporter_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"), index=True)

    kind: Mapped[ReportKind]
    reason: Mapped[ReportReason]
    words: Mapped[str]

    song_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="CASCADE"), index=True
    )
    song_title: Mapped[str | None]
    person_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), index=True
    )
    playlist_public_id: Mapped[UUID | None]
    playlist_title: Mapped[str | None]

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    decision: Mapped[ReportDecision | None]
    decided_at: Mapped[datetime | None]
