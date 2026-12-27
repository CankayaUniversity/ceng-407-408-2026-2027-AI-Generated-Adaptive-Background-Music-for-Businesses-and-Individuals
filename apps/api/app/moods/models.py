from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.moods.schemas import Activity, MoodSource
from app.users.models import User


def make_score_checks() -> tuple[sa.CheckConstraint, ...]:
    return (
        sa.CheckConstraint("valence BETWEEN -1 AND 1", name="valence"),
        sa.CheckConstraint("texture BETWEEN -1 AND 1", name="texture"),
        sa.CheckConstraint("energy BETWEEN -1 AND 1", name="energy"),
    )


class RoomMood(Base):
    __tablename__ = "moods"

    __table_args__ = (
        sa.Index(None, "user_id", "created_at"),
        *make_score_checks(),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"))

    source: Mapped[MoodSource]
    place: Mapped[str | None]
    name: Mapped[str]
    summary: Mapped[str]
    tags: Mapped[list[str]] = mapped_column(postgresql.ARRAY(sa.String))
    activity: Mapped[Activity]

    valence: Mapped[float]
    texture: Mapped[float]
    energy: Mapped[float]

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
