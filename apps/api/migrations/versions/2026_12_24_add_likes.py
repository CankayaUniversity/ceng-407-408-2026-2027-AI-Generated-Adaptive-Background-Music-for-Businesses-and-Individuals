import sqlalchemy as sa
from alembic import op

revision: str = "5d9e7f3a1c84"
down_revision: str | None = "b1c0d64f2a7e"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "likes",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["song_id"], ["songs.id"], name=op.f("fk_likes_song_id_songs"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_likes_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", "song_id", name=op.f("pk_likes")),
    )
    op.create_index(op.f("ix_likes_song_id"), "likes", ["song_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_likes_song_id"), table_name="likes")
    op.drop_table("likes")
