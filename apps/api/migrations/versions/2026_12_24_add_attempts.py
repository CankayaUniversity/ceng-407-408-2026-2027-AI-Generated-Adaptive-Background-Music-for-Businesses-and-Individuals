import sqlalchemy as sa
from alembic import op

revision: str = "c88b64bd3bdf"
down_revision: str | None = None
branch_labels: tuple[str, ...] | None = ("app",)
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "attempts",
        sa.Column("limit_name", sa.String(), nullable=False),
        sa.Column("visitor", sa.LargeBinary(), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("limit_name", "visitor", name=op.f("pk_attempts")),
    )


def downgrade() -> None:
    op.drop_table("attempts")
