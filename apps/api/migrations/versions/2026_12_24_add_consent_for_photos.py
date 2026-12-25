import sqlalchemy as sa
from alembic import op

revision: str = "ae00c9e3132f"
down_revision: str | None = "493c3db835ec"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("allows_photos", sa.Boolean(), nullable=True))

    op.execute("UPDATE users SET allows_photos = false")

    op.alter_column("users", "allows_photos", nullable=False)


def downgrade() -> None:
    op.drop_column("users", "allows_photos")
