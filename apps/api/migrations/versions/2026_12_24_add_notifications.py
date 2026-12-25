import sqlalchemy as sa
from alembic import op

revision: str = "79288c929e24"
down_revision: str | None = "8a5cd81a9f42"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "song_ready",
                "song_failed",
                "new_follower",
                "playlist_copied",
                "report_decided",
                name="notificationkind",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column("person_id", sa.Integer(), nullable=True),
        sa.Column("song_id", sa.Integer(), nullable=True),
        sa.Column("playlist_public_id", sa.Uuid(), nullable=True),
        sa.Column("playlist_title", sa.String(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "kind <> 'playlist_copied' OR playlist_public_id IS NOT NULL",
            name=op.f("ck_notifications_news_of_a_copy_has_a_playlist"),
        ),
        sa.CheckConstraint(
            "kind NOT IN ('new_follower', 'playlist_copied') OR person_id IS NOT NULL",
            name=op.f("ck_notifications_news_of_a_person_has_a_person"),
        ),
        sa.CheckConstraint(
            "kind NOT IN ('song_ready', 'song_failed') OR song_id IS NOT NULL",
            name=op.f("ck_notifications_news_of_a_song_has_a_song"),
        ),
        sa.CheckConstraint(
            "(playlist_public_id IS NULL) = (playlist_title IS NULL)",
            name=op.f("ck_notifications_playlist_is_complete"),
        ),
        sa.ForeignKeyConstraint(
            ["person_id"],
            ["users.id"],
            name=op.f("fk_notifications_person_id_users"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["song_id"],
            ["songs.id"],
            name=op.f("fk_notifications_song_id_songs"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_notifications_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_notifications")),
        sa.UniqueConstraint("public_id", name=op.f("uq_notifications_public_id")),
    )
    op.create_index(
        op.f("ix_notifications_person_id"), "notifications", ["person_id"], unique=False
    )
    op.create_index(op.f("ix_notifications_song_id"), "notifications", ["song_id"], unique=False)
    op.create_index(
        op.f("ix_notifications_user_id_created_at"),
        "notifications",
        ["user_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_notifications_user_id_created_at"), table_name="notifications")
    op.drop_index(op.f("ix_notifications_song_id"), table_name="notifications")
    op.drop_index(op.f("ix_notifications_person_id"), table_name="notifications")
    op.drop_table("notifications")
