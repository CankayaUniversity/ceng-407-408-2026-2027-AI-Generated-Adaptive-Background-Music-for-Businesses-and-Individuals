import sqlalchemy as sa
from alembic import op

revision: str = "8a1f6c2e94d7"
down_revision: str | None = "5d0e9b7a3c14"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("accepted_terms", sa.Date(), nullable=True))
    op.add_column(
        "users", sa.Column("accepted_terms_at", sa.DateTime(timezone=True), nullable=True)
    )

    op.create_check_constraint(
        op.f("ck_users_terms_acceptance_is_complete"),
        "users",
        "(accepted_terms IS NULL) = (accepted_terms_at IS NULL)",
    )


def downgrade() -> None:
    op.drop_column("users", "accepted_terms_at")
    op.drop_column("users", "accepted_terms")
