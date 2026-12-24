import sqlalchemy as sa
from alembic import op

revision: str = "961c59b76db1"
down_revision: str | None = "0303465d44a8"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("songs", sa.Column("restarts", sa.Integer(), server_default="0", nullable=False))


def downgrade() -> None:
    op.drop_column("songs", "restarts")
