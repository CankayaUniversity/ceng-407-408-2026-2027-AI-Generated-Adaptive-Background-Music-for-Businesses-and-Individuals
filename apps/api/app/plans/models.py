from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.plans.schemas import SONGS_OF_A_PLAN, PlanState
from app.songs.models import FailureReason, Song, Wishes, Work, make_wish_checks
from app.songs.schemas import FASTEST_TEMPO, SLOWEST_TEMPO, Genre
from app.users.models import User


class SavedPlannedSong(Base):
    __tablename__ = "planned_songs"

    __table_args__ = (
        sa.CheckConstraint(f"number BETWEEN 1 AND {SONGS_OF_A_PLAN}", name="number"),
        sa.CheckConstraint(f"tempo BETWEEN {SLOWEST_TEMPO} AND {FASTEST_TEMPO}", name="tempo"),
    )

    plan_id: Mapped[int] = mapped_column(
        sa.ForeignKey("plans.id", ondelete="CASCADE"), primary_key=True
    )
    number: Mapped[int] = mapped_column(primary_key=True)

    title: Mapped[str]
    description: Mapped[str]
    genre: Mapped[Genre]
    tempo: Mapped[int]
    sound_tags: Mapped[list[str]] = mapped_column(postgresql.ARRAY(sa.String))
    recipe: Mapped[str | None]
    lead: Mapped[str | None]
    prompt: Mapped[str]

    song_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="SET NULL"), index=True
    )


class SavedPlan(Wishes, Base):
    __tablename__ = "plans"

    __table_args__ = (
        sa.Index(None, "user_id", "created_at"),
        *make_wish_checks(),
        sa.CheckConstraint(
            "(state = 'failed') = (failure_reason IS NOT NULL)", name="only_failed_has_a_reason"
        ),
        sa.CheckConstraint(
            "(state = 'working') = (ended_at IS NULL)", name="only_ended_has_an_end"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"))

    state: Mapped[PlanState] = mapped_column(default=PlanState.WORKING)
    failure_reason: Mapped[FailureReason | None]
    last_work_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(Work.id, ondelete="SET NULL"), index=True
    )

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    ended_at: Mapped[datetime | None]

    songs: Mapped[list[SavedPlannedSong]] = relationship(
        cascade="all, delete-orphan", order_by=SavedPlannedSong.number, passive_deletes=True
    )
