import sqlalchemy as sa
from alembic import op

revision: str = "70438fed104d"
down_revision: str | None = "61822bf2d7ef"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("notifications", sa.Column("song_title", sa.String(), nullable=True))
    op.add_column("reports", sa.Column("song_title", sa.String(), nullable=True))

    op.execute(
        "UPDATE notifications SET song_title = songs.title FROM songs"
        " WHERE songs.id = notifications.song_id"
    )
    op.execute(
        "UPDATE reports SET song_title = songs.title FROM songs WHERE songs.id = reports.song_id"
    )

    op.create_check_constraint(
        op.f("ck_notifications_only_a_failed_song_has_no_title"),
        "notifications",
        "(song_id IS NULL) = (song_title IS NULL)"
        " OR (kind = 'song_failed' AND song_id IS NOT NULL)",
    )
    op.create_check_constraint(
        op.f("ck_reports_song_is_complete"),
        "reports",
        "(song_id IS NULL) = (song_title IS NULL)",
    )


def downgrade() -> None:
    op.drop_column("reports", "song_title")
    op.drop_column("notifications", "song_title")
