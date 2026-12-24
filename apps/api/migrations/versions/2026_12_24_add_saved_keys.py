import sqlalchemy as sa
from alembic import op

revision: str = "8fba3e7cc633"
down_revision: str | None = "c88b64bd3bdf"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "saved_keys",
        sa.Column("name", sa.String(length=50), nullable=False),
        sa.Column("encrypted_key", sa.LargeBinary(), nullable=False),
        sa.Column("last_four", sa.String(length=4), nullable=False),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("name", name=op.f("pk_saved_keys")),
    )


def downgrade() -> None:
    op.drop_table("saved_keys")
