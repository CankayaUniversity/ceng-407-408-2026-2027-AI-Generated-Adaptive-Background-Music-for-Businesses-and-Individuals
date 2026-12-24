import sqlalchemy as sa
from alembic import op

revision: str = "da21d32aff25"
down_revision: str | None = "961c59b76db1"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("providers", sa.Column("songs_at_once", sa.Integer(), nullable=True))
    op.create_check_constraint(
        op.f("ck_providers_only_music_has_songs_at_once"),
        "providers",
        "(kind = 'music') = (songs_at_once IS NOT NULL)",
    )
    op.create_check_constraint(
        op.f("ck_providers_songs_at_once"), "providers", "songs_at_once BETWEEN 1 AND 3"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_providers_songs_at_once"), "providers")
    op.drop_constraint(op.f("ck_providers_only_music_has_songs_at_once"), "providers")
    op.drop_column("providers", "songs_at_once")
