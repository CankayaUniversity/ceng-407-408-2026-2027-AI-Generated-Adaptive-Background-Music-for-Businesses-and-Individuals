from datetime import date, datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.core.language import Language
from app.users.schemas import LONGEST_CROSSFADE_SECONDS, USERNAME_PATTERN, Role, VenueType


class UserStyle(Base):
    __tablename__ = "user_styles"

    user_id: Mapped[int] = mapped_column(
        sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    slug: Mapped[str] = mapped_column(primary_key=True)


class User(Base):
    __tablename__ = "users"

    __table_args__ = (
        sa.CheckConstraint("email = lower(email)", name="email_in_lower_case"),
        sa.CheckConstraint(
            "(accepted_terms IS NULL) = (accepted_terms_at IS NULL)",
            name="terms_acceptance_is_complete",
        ),
        sa.CheckConstraint(f"username ~ '{USERNAME_PATTERN}'", name="username"),
        sa.CheckConstraint(
            f"crossfade_seconds BETWEEN 0 AND {LONGEST_CROSSFADE_SECONDS}",
            name="crossfade_seconds",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)

    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[Role] = mapped_column(default=Role.USER)
    block_reason: Mapped[str | None]

    name: Mapped[str]
    username: Mapped[str] = mapped_column(unique=True)
    bio: Mapped[str] = mapped_column(default="")
    picture_file: Mapped[str | None]
    venue_type: Mapped[VenueType | None]

    search_name: Mapped[str] = mapped_column(
        sa.Computed("search_form(name::text)", persisted=True), deferred=True
    )

    language: Mapped[Language]
    keeps_history: Mapped[bool] = mapped_column(default=True)
    plays_similar_songs: Mapped[bool] = mapped_column(default=True)
    tells_about_followers: Mapped[bool] = mapped_column(default=True)
    crossfade_seconds: Mapped[int] = mapped_column(default=0)
    allows_photos: Mapped[bool] = mapped_column(default=False)

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
    accepted_terms: Mapped[date | None]
    accepted_terms_at: Mapped[datetime | None]
    finished_onboarding_at: Mapped[datetime | None]

    styles: Mapped[list[UserStyle]] = relationship(
        cascade="all, delete-orphan", order_by=UserStyle.slug, passive_deletes=True
    )


class Follow(Base):
    __tablename__ = "follows"

    __table_args__ = (sa.CheckConstraint("follower_id <> followed_id", name="nobody_follows_self"),)

    follower_id: Mapped[int] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), primary_key=True
    )
    followed_id: Mapped[int] = mapped_column(
        sa.ForeignKey(User.id, ondelete="CASCADE"), primary_key=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
