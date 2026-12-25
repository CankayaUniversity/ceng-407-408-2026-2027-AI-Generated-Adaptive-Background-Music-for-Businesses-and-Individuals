from datetime import datetime
from enum import StrEnum
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.core.language import Language
from app.users.models import User
from app.users.schemas import Role


class LinkKind(StrEnum):
    SIGN_UP = "sign_up"
    RESET = "password"


class MailKind(StrEnum):
    INVITATION = "invitation"
    SIGN_UP_LINK = "sign_up_link"
    HAS_ACCOUNT = "has_account"
    RESET_LINK = "reset_link"
    LOGIN_CHANGED = "login_changed"
    ACCOUNT_DELETED = "account_deleted"
    TEST = "test"


class LoginSession(Base):
    __tablename__ = "sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"), index=True)
    token_hash: Mapped[bytes] = mapped_column(unique=True)

    browser: Mapped[str | None]
    system: Mapped[str | None]

    last_used_at: Mapped[datetime]
    ends_at: Mapped[datetime]


class EmailLink(Base):
    __tablename__ = "email_links"

    __table_args__ = (
        sa.CheckConstraint("email = lower(email)", name="email_in_lower_case"),
        sa.CheckConstraint("kind = 'sign_up' OR role IS NULL", name="only_sign_up_has_a_role"),
        sa.CheckConstraint(
            "made_by_id IS NULL OR role IS NOT NULL", name="only_an_invitation_has_a_maker"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    kind: Mapped[LinkKind]

    email: Mapped[str] = mapped_column(index=True)
    role: Mapped[Role | None]
    made_by_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), index=True
    )

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    ends_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


class WaitingMail(Base):
    __tablename__ = "waiting_mails"

    __table_args__ = (
        sa.CheckConstraint(
            "CASE WHEN kind IN ('invitation', 'sign_up_link', 'reset_link')"
            " THEN link_id IS NOT NULL"
            " ELSE link_id IS NULL AND kind IN ('login_changed', 'account_deleted') END",
            name="only_a_mail_about_a_link_has_a_link",
        ),
        sa.CheckConstraint("email = lower(email)", name="email_in_lower_case"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    link_id: Mapped[int | None] = mapped_column(
        sa.ForeignKey(EmailLink.id, ondelete="CASCADE"), index=True
    )

    kind: Mapped[MailKind]
    email: Mapped[str]
    language: Mapped[Language]
    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
