import sqlalchemy as sa
from alembic import op

revision: str = "44e7a691b464"
down_revision: str | None = "6e0e2a50c7c5"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.alter_column("work", "song_id", existing_type=sa.INTEGER(), nullable=True)
    op.drop_constraint(op.f("fk_work_song_id_songs"), "work", type_="foreignkey")
    op.create_foreign_key(
        op.f("fk_work_song_id_songs"), "work", "songs", ["song_id"], ["id"], ondelete="SET NULL"
    )

    op.execute(
        "UPDATE work SET ended_at = now(), result = 'unknown', error = 'interrupted'"
        " WHERE ended_at IS NULL"
    )
    op.execute("DELETE FROM songs")

    op.add_column("songs", sa.Column("user_id", sa.Integer(), nullable=False))
    op.add_column(
        "songs",
        sa.Column(
            "visibility",
            sa.Enum("private", "unlisted", "public", name="visibility", native_enum=False),
            nullable=False,
        ),
    )
    op.add_column("songs", sa.Column("hidden_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column(
        "songs", sa.Column("play_count", sa.Integer(), server_default="0", nullable=False)
    )
    op.create_check_constraint(op.f("ck_songs_play_count"), "songs", "play_count >= 0")
    op.drop_constraint(op.f("uq_songs_request_id"), "songs", type_="unique")
    op.create_unique_constraint(
        op.f("uq_songs_user_id_request_id"), "songs", ["user_id", "request_id"]
    )
    op.create_foreign_key(op.f("fk_songs_user_id_users"), "songs", "users", ["user_id"], ["id"])


def downgrade() -> None:
    op.execute("DELETE FROM work WHERE song_id IS NULL")
    op.drop_constraint(op.f("fk_work_song_id_songs"), "work", type_="foreignkey")
    op.create_foreign_key(op.f("fk_work_song_id_songs"), "work", "songs", ["song_id"], ["id"])
    op.alter_column("work", "song_id", existing_type=sa.INTEGER(), nullable=False)
    op.drop_constraint(op.f("fk_songs_user_id_users"), "songs", type_="foreignkey")
    op.drop_constraint(op.f("uq_songs_user_id_request_id"), "songs", type_="unique")
    op.create_unique_constraint(op.f("uq_songs_request_id"), "songs", ["request_id"])
    op.drop_constraint(op.f("ck_songs_play_count"), "songs", type_="check")
    op.drop_column("songs", "play_count")
    op.drop_column("songs", "hidden_at")
    op.drop_column("songs", "visibility")
    op.drop_column("songs", "user_id")
