from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.queue import TASKS_AT_THE_SAME_TIME

SHOWN_CHARACTERS = 4
BUDGET_DIGITS = 10
BUDGET_DECIMALS = 2
MOST_SONGS_AT_ONCE = TASKS_AT_THE_SAME_TIME - 1


class ProviderKind(StrEnum):
    PHOTO = "photo"
    TEXT = "text"
    MUSIC = "music"


class ProviderService(StrEnum):
    OPENAI_FORMAT = "openai_format"
    ELEVENLABS = "elevenlabs"


class SavedKey(Base):
    __tablename__ = "saved_keys"

    name: Mapped[str] = mapped_column(sa.String(50), primary_key=True)

    encrypted_key: Mapped[bytes]
    last_four: Mapped[str] = mapped_column(sa.String(SHOWN_CHARACTERS))
    changed_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())


class Provider(Base):
    __tablename__ = "providers"

    __table_args__ = (
        sa.CheckConstraint(
            "(kind = 'music') = (service = 'elevenlabs')", name="service_fits_the_kind"
        ),
        sa.CheckConstraint(
            "num_nulls(address, extra_fields) = CASE WHEN kind = 'music' THEN 2 ELSE 0 END",
            name="only_music_has_no_address",
        ),
        sa.CheckConstraint(
            "(kind = 'music') = (songs_at_once IS NOT NULL)", name="only_music_has_songs_at_once"
        ),
        sa.CheckConstraint(
            f"songs_at_once BETWEEN 1 AND {MOST_SONGS_AT_ONCE}", name="songs_at_once"
        ),
    )

    kind: Mapped[ProviderKind] = mapped_column(primary_key=True)

    service: Mapped[ProviderService]
    address: Mapped[str | None]
    model: Mapped[str]
    extra_fields: Mapped[dict[str, Any] | None] = mapped_column(postgresql.JSONB(none_as_null=True))
    songs_at_once: Mapped[int | None]
    changed_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())


class SiteSettings(Base):
    __tablename__ = "site_settings"

    __table_args__ = (
        sa.CheckConstraint("is_only_row", name="only_one_row"),
        sa.CheckConstraint("monthly_budget >= 0", name="monthly_budget"),
    )

    is_only_row: Mapped[bool] = mapped_column(primary_key=True, default=True)

    monthly_budget: Mapped[Decimal | None] = mapped_column(
        sa.Numeric(BUDGET_DIGITS, BUDGET_DECIMALS)
    )
