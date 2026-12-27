from datetime import datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Mapped, mapped_column

from app.clients.mail import MailSecurity
from app.core.database import Base
from app.core.queue import MOST_SONGS_AT_ONCE

SHOWN_CHARACTERS = 4
BUDGET_DIGITS = 10
BUDGET_DECIMALS = 2
MOST_SONGS_EACH_DAY = 100
LONGEST_AUDIT_TARGET = 36
LARGEST_PORT = 65_535
DOOR_LENGTH = 16


class ProviderKind(StrEnum):
    PHOTO = "photo"
    TEXT = "text"
    MUSIC = "music"


class ProviderService(StrEnum):
    OPENAI_FORMAT = "openai_format"
    ANTHROPIC = "anthropic"
    ELEVENLABS = "elevenlabs"


class AuditAction(StrEnum):
    CHANGE_PROVIDER = "change_provider"
    TEST_PROVIDER = "test_provider"
    CHANGE_BUDGET = "change_budget"
    CHANGE_SITE_CHOICES = "change_site_choices"
    CHANGE_MAIL_ACCOUNT = "change_mail_account"
    CHANGE_DOOR = "change_door"
    SEND_TEST_MAIL = "send_test_mail"
    INVITE_PERSON = "invite_person"
    DELETE_INVITATION = "delete_invitation"
    CHANGE_ROLE = "change_role"
    BLOCK_ACCOUNT = "block_account"
    UNBLOCK_ACCOUNT = "unblock_account"
    DELETE_ACCOUNT = "delete_account"
    DECIDE_REPORT = "decide_report"
    HIDE_CONTENT = "hide_content"
    SHOW_CONTENT = "show_content"


class SettingsGroup(StrEnum):
    BUDGET = "budget"
    SITE_CHOICES = "site_choices"
    MAIL_ACCOUNT = "mail_account"
    DOOR = "door"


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
            "(service = 'openai_format') = (address IS NOT NULL)",
            name="only_the_openai_format_has_an_address",
        ),
        sa.CheckConstraint(
            "(kind = 'music') = (extra_fields IS NULL)", name="only_music_has_no_extra_fields"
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
        sa.CheckConstraint(
            f"songs_each_day BETWEEN 0 AND {MOST_SONGS_EACH_DAY}", name="songs_each_day"
        ),
    )

    is_only_row: Mapped[bool] = mapped_column(primary_key=True, default=True)

    monthly_budget: Mapped[Decimal | None] = mapped_column(
        sa.Numeric(BUDGET_DIGITS, BUDGET_DECIMALS)
    )

    sign_up_is_open: Mapped[bool]
    web_address: Mapped[str | None]
    songs_each_day: Mapped[int]
    operator: Mapped[str]
    contact_email: Mapped[str | None]


class MailServer(Base):
    __tablename__ = "mail_server"

    __table_args__ = (
        sa.CheckConstraint("is_only_row", name="only_one_row"),
        sa.CheckConstraint(f"port BETWEEN 1 AND {LARGEST_PORT}", name="port"),
    )

    is_only_row: Mapped[bool] = mapped_column(primary_key=True, default=True)

    server: Mapped[str]
    port: Mapped[int]
    security: Mapped[MailSecurity]
    sender: Mapped[str]
    username: Mapped[str | None]
    changed_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())


class AdminDoor(Base):
    __tablename__ = "admin_door"

    __table_args__ = (
        sa.CheckConstraint("is_only_row", name="only_one_row"),
        sa.CheckConstraint(f"word ~ '^[a-z0-9]{{{DOOR_LENGTH}}}$'", name="word"),
    )

    is_only_row: Mapped[bool] = mapped_column(primary_key=True, default=True)

    word: Mapped[str] = mapped_column(sa.String(DOOR_LENGTH))


class AuditEntry(Base):
    __tablename__ = "audit_log"

    __table_args__ = (
        sa.CheckConstraint(f"target ~ '^[a-z0-9_-]{{1,{LONGEST_AUDIT_TARGET}}}$'", name="target"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    made_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())

    admin_public_id: Mapped[UUID]
    admin: Mapped[str]
    action: Mapped[AuditAction]
    target: Mapped[str]
