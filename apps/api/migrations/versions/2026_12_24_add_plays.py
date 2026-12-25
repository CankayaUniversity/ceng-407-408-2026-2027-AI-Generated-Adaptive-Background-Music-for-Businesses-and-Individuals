import sqlalchemy as sa
from alembic import op

revision: str = "8a5cd81a9f42"
down_revision: str | None = "47c0093aa872"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "plays",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=False),
        sa.Column(
            "played_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["song_id"], ["songs.id"], name=op.f("fk_plays_song_id_songs"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_plays_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_plays")),
        sa.UniqueConstraint("public_id", name=op.f("uq_plays_public_id")),
    )
    op.create_index(op.f("ix_plays_song_id"), "plays", ["song_id"], unique=False)
    op.create_index(
        op.f("ix_plays_user_id_played_at"), "plays", ["user_id", "played_at"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_plays_user_id_played_at"), table_name="plays")
    op.drop_index(op.f("ix_plays_song_id"), table_name="plays")
    op.drop_table("plays")
