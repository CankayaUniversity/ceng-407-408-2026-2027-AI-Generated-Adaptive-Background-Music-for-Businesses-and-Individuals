import sqlalchemy as sa
from alembic import op

revision: str = "b5b3314e64c8"
down_revision: str | None = "70438fed104d"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.alter_column("site_settings", "web_address", existing_type=sa.VARCHAR(), nullable=True)

    op.execute(
        "UPDATE site_settings SET web_address = NULL"
        " WHERE web_address = 'http://localhost:3000'"
        " AND NOT EXISTS (SELECT FROM mail_server)"
    )


def downgrade() -> None:
    op.execute(
        "UPDATE site_settings SET web_address = 'http://localhost:3000' WHERE web_address IS NULL"
    )

    op.alter_column("site_settings", "web_address", existing_type=sa.VARCHAR(), nullable=False)
