import sqlalchemy as sa
from alembic import op

revision: str = "5e1f8a3c9d70"
down_revision: str | None = "8a1f6c2e94d7"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None

TABLES = ("moods", "plans", "songs")


def upgrade() -> None:
    for table in TABLES:
        op.add_column(table, sa.Column("place", sa.String(), nullable=True))


def downgrade() -> None:
    for table in reversed(TABLES):
        op.drop_column(table, "place")
