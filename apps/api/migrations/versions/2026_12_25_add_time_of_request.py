import sqlalchemy as sa
from alembic import op

revision: str = "f277d3971c98"
down_revision: str | None = "2eb3d61dbea3"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("work", sa.Column("asked_at", sa.DateTime(timezone=True), nullable=True))

    op.execute("UPDATE work SET asked_at = started_at WHERE kind = 'music'")
    op.execute(
        "UPDATE work SET asked_at = songs.created_at FROM songs"
        " WHERE songs.id = work.song_id AND work.kind = 'music'"
    )

    op.create_check_constraint(
        op.f("ck_work_only_music_has_a_request"),
        "work",
        "(kind = 'music') = (asked_at IS NOT NULL)",
    )


def downgrade() -> None:
    op.drop_column("work", "asked_at")
