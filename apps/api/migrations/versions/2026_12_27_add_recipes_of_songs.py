import sqlalchemy as sa
from alembic import op

revision: str = "3d9b5f7a1c46"
down_revision: str | None = "b5b3314e64c8"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    for table in ("songs", "planned_songs"):
        op.add_column(table, sa.Column("recipe", sa.String(), nullable=True))
        op.add_column(table, sa.Column("lead", sa.String(), nullable=True))

    op.add_column("songs", sa.Column("new_description", sa.String(), nullable=True))

    op.create_check_constraint(
        op.f("ck_songs_only_a_planned_song_changes"),
        "songs",
        "new_description IS NULL OR prompt IS NOT NULL",
    )


def downgrade() -> None:
    op.drop_column("songs", "new_description")

    for table in ("planned_songs", "songs"):
        op.drop_column(table, "lead")
        op.drop_column(table, "recipe")
