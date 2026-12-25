import sqlalchemy as sa
from alembic import op

revision: str = "493c3db835ec"
down_revision: str | None = "f97760915427"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "unused_files",
        sa.Column("name", sa.String(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("name", name=op.f("pk_unused_files")),
    )


def downgrade() -> None:
    op.drop_table("unused_files")
