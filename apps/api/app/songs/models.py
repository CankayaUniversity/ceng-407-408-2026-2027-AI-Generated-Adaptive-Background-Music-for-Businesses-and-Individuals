from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.language import Language
from app.moods.models import make_score_checks
from app.songs.schemas import (
    FASTEST_TEMPO,
    LONGEST_SONG_MS,
    SHORTEST_SONG_MS,
    SLOWEST_TEMPO,
    Genre,
    Visibility,
)
from app.users.models import User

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
    PHOTO = "photo"
    WORDS = "words"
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


def make_wish_checks() -> tuple[sa.CheckConstraint, ...]:
    return (
        *make_score_checks(),
        sa.CheckConstraint(
            f"length_ms BETWEEN {SHORTEST_SONG_MS} AND {LONGEST_SONG_MS}", name="length"
        ),
    )


class Wishes:
    valence: Mapped[float]
    texture: Mapped[float]
    energy: Mapped[float]
    place: Mapped[str | None]
    summary: Mapped[str | None]
    tags: Mapped[list[str] | None] = mapped_column(postgresql.ARRAY(sa.String))
    wish: Mapped[str]
    length_ms: Mapped[int]
    instrumental: Mapped[bool]
    title_language: Mapped[Language]


def copy_wishes(source: Wishes) -> dict[str, Any]:
    return {name: getattr(source, name) for name in Wishes.__annotations__}


class Song(Wishes, Base):
    __tablename__ = "songs"

    __table_args__ = (
        sa.UniqueConstraint("user_id", "request_id"),
        sa.Index(
            "ix_songs_open",
            "state",
            "id",
            postgresql_where=sa.text("state IN ('waiting', 'working')"),
        ),
        sa.Index("ix_songs_ready", "ended_at", postgresql_where=sa.text("state = 'ready'")),
        *make_wish_checks(),
        sa.CheckConstraint(f"tempo BETWEEN {SLOWEST_TEMPO} AND {FASTEST_TEMPO}", name="tempo"),
        sa.CheckConstraint("play_count >= 0", name="play_count"),
        sa.CheckConstraint(
            "state <> 'ready' OR num_nulls(title, description, genre, tempo, sound_tags,"
            " file_name, service_song_id, real_length_ms) = 0",
            name="ready_is_complete",
        ),
        sa.CheckConstraint(
            "(state = 'failed') = (failure_reason IS NOT NULL)", name="only_failed_has_a_reason"
        ),
        sa.CheckConstraint(
            "(state IN ('waiting', 'working')) = (ended_at IS NULL)", name="only_ended_has_an_end"
        ),
        sa.CheckConstraint(
            "new_description IS NULL OR prompt IS NOT NULL", name="only_a_planned_song_changes"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id))
    request_id: Mapped[UUID]

    visibility: Mapped[Visibility] = mapped_column(default=Visibility.PRIVATE)
    hidden_at: Mapped[datetime | None]
    play_count: Mapped[int] = mapped_column(server_default="0")

    state: Mapped[SongState] = mapped_column(default=SongState.WAITING)
    failure_reason: Mapped[FailureReason | None]
    restarts: Mapped[int] = mapped_column(server_default="0")

    title: Mapped[str | None]
    description: Mapped[str | None]
    genre: Mapped[Genre | None]
    tempo: Mapped[int | None]
    sound_tags: Mapped[list[str] | None] = mapped_column(postgresql.ARRAY(sa.String))
    recipe: Mapped[str | None]
    lead: Mapped[str | None]
    prompt: Mapped[str | None]
    new_description: Mapped[str | None]

    search_title: Mapped[str | None] = mapped_column(
        sa.Computed("search_form(title::text)", persisted=True), deferred=True
    )
    search_tags: Mapped[str | None] = mapped_column(
        sa.Computed("search_form_of_list(sound_tags::text[])", persisted=True), deferred=True
    )

    service_song_id: Mapped[str | None]
    file_name: Mapped[str | None]
    real_length_ms: Mapped[int | None]

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    started_at: Mapped[datetime | None]
    ended_at: Mapped[datetime | None]


class Like(Base):
    __tablename__ = "likes"

    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), primary_key=True
    )
    song_id: Mapped[int] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="CASCADE"), primary_key=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())


class Work(Base):
    __tablename__ = "work"

    __table_args__ = (
        sa.CheckConstraint("(ended_at IS NULL) = (result IS NULL)", name="only_ended_has_a_result"),
        sa.CheckConstraint(
            "(coalesce(result, 'succeeded') = 'succeeded') = (error IS NULL)",
            name="only_a_problem_has_an_error",
        ),
        sa.CheckConstraint("cost >= 0", name="cost"),
        sa.CheckConstraint(
            "(kind = 'music') = (asked_at IS NOT NULL)", name="only_music_has_a_request"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    song_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(Song.id, ondelete="SET NULL"), index=True
    )
    plan_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey("plans.id", ondelete="SET NULL"), index=True
    )
    user_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(User.id, ondelete="SET NULL"), index=True
    )

    kind: Mapped[WorkKind]
    service: Mapped[str]
    model: Mapped[str]
    cost: Mapped[Decimal | None] = mapped_column(sa.Numeric(10, COST_DECIMALS))

    asked_at: Mapped[datetime | None]
    result: Mapped[WorkResult | None]
    error: Mapped[WorkError | None]

    started_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    ended_at: Mapped[datetime | None]
