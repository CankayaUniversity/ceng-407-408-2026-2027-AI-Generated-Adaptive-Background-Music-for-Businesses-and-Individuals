import sqlalchemy as sa
from alembic import op

revision: str = "c7ac62aa89ff"
down_revision: str | None = "da21d32aff25"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(), nullable=False),
        sa.Column("password_hash", sa.String(), nullable=False),
        sa.Column(
            "role",
            sa.Enum("user", "moderator", "admin", name="role", native_enum=False),
            nullable=False,
        ),
        sa.Column("block_reason", sa.String(), nullable=True),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("username", sa.String(), nullable=False),
        sa.Column("bio", sa.String(), nullable=False),
        sa.Column("picture_file", sa.String(), nullable=True),
        sa.Column(
            "venue_type",
            sa.Enum(
                "cafe",
                "restaurant",
                "bar",
                "shop",
                "gym",
                "hotel",
                "office",
                "home",
                name="venuetype",
                native_enum=False,
            ),
            nullable=True,
        ),
        sa.Column(
            "language", sa.Enum("tr", "en", name="language", native_enum=False), nullable=False
        ),
        sa.Column("keeps_history", sa.Boolean(), nullable=False),
        sa.Column("plays_similar_songs", sa.Boolean(), nullable=False),
        sa.Column("tells_about_followers", sa.Boolean(), nullable=False),
        sa.Column("crossfade_seconds", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("finished_onboarding_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("username ~ '^[a-z0-9_]{3,30}$'", name=op.f("ck_users_username")),
        sa.CheckConstraint(
            "crossfade_seconds BETWEEN 0 AND 12", name=op.f("ck_users_crossfade_seconds")
        ),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_users_email_in_lower_case")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
        sa.UniqueConstraint("public_id", name=op.f("uq_users_public_id")),
        sa.UniqueConstraint("username", name=op.f("uq_users_username")),
    )
    op.create_table(
        "user_styles",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("slug", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_user_styles_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", "slug", name=op.f("pk_user_styles")),
    )


def downgrade() -> None:
    op.drop_table("user_styles")
    op.drop_table("users")
