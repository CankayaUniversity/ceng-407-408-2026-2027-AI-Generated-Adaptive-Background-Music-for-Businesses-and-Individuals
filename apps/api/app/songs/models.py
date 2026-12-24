from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.language import Language
from app.songs.schemas import LONGEST_SONG_MS, SHORTEST_SONG_MS

COST_DECIMALS = 4


class SongState(StrEnum):
    WAITING = "waiting"
    WORKING = "working"
    READY = "ready"
    CANCELED = "canceled"
    FAILED = "failed"
    NEEDS_REVIEW = "needs_review"


class FailureReason(StrEnum):
    ARTIST_NAME = "artist_name"
    HARMFUL_TEXT = "harmful_text"
    UNAVAILABLE = "unavailable"
    OTHER = "other"


class WorkKind(StrEnum):
    PLAN = "plan"
    MUSIC = "music"


class WorkResult(StrEnum):
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    UNKNOWN = "unknown"


class WorkError(StrEnum):
    BUSY = "busy"
    UNREACHABLE = "unreachable"
    REFUSED = "refused"
    PROMPT_REFUSED = "prompt_refused"
    RESULT_UNKNOWN = "result_unknown"
    INTERRUPTED = "interrupted"
    WRONG_AUDIO = "wrong_audio"


class Song(Base):
    __tablename__ = "songs"

    __table_args__ = (
        sa.CheckConstraint("valence BETWEEN -1 AND 1", name="valence"),
        sa.CheckConstraint("texture BETWEEN -1 AND 1", name="texture"),
        sa.CheckConstraint("energy BETWEEN -1 AND 1", name="energy"),
        sa.CheckConstraint(
            f"length_ms BETWEEN {SHORTEST_SONG_MS} AND {LONGEST_SONG_MS}", name="length"
        ),
        sa.CheckConstraint(
            "state <> 'ready' OR num_nulls(title, file_name, service_song_id, real_length_ms) = 0",
            name="ready_is_complete",
        ),
        sa.CheckConstraint(
            "(state = 'failed') = (failure_reason IS NOT NULL)", name="only_failed_has_a_reason"
        ),
        sa.CheckConstraint(
            "(state IN ('waiting', 'working')) = (ended_at IS NULL)", name="only_ended_has_an_end"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    request_id: Mapped[UUID] = mapped_column(unique=True)

    state: Mapped[SongState] = mapped_column(default=SongState.WAITING)
    failure_reason: Mapped[FailureReason | None]
    restarts: Mapped[int] = mapped_column(server_default="0")

    valence: Mapped[float]
    texture: Mapped[float]
    energy: Mapped[float]
    summary: Mapped[str | None]
    tags: Mapped[list[str] | None] = mapped_column(postgresql.ARRAY(sa.String))
    wish: Mapped[str]
    length_ms: Mapped[int]
    instrumental: Mapped[bool]
    title_language: Mapped[Language]

    title: Mapped[str | None]
    prompt: Mapped[str | None]

    service_song_id: Mapped[str | None]
    file_name: Mapped[str | None]
    real_length_ms: Mapped[int | None]

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    started_at: Mapped[datetime | None]
    ended_at: Mapped[datetime | None]


class Work(Base):
    __tablename__ = "work"

    __table_args__ = (
        sa.CheckConstraint("(ended_at IS NULL) = (result IS NULL)", name="only_ended_has_a_result"),
        sa.CheckConstraint(
            "(coalesce(result, 'succeeded') = 'succeeded') = (error IS NULL)",
            name="only_a_problem_has_an_error",
        ),
        sa.CheckConstraint("cost >= 0", name="cost"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    song_id: Mapped[int] = mapped_column(sa.ForeignKey(Song.id), index=True)

    kind: Mapped[WorkKind]
    service: Mapped[str]
    model: Mapped[str]
    cost: Mapped[Decimal | None] = mapped_column(sa.Numeric(10, COST_DECIMALS))

    result: Mapped[WorkResult | None]
    error: Mapped[WorkError | None]

    started_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    ended_at: Mapped[datetime | None]
