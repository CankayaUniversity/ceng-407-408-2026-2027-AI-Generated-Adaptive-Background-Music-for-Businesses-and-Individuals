import sqlalchemy as sa
from alembic import op

revision: str = "86ddbfe3956f"
down_revision: str | None = "15913a800524"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("site_settings", sa.Column("sign_up_is_open", sa.Boolean(), nullable=True))
    op.add_column("site_settings", sa.Column("web_address", sa.String(), nullable=True))
    op.add_column("site_settings", sa.Column("songs_each_day", sa.Integer(), nullable=True))
    op.add_column("site_settings", sa.Column("operator", sa.String(), nullable=True))
    op.add_column("site_settings", sa.Column("contact_email", sa.String(), nullable=True))

    op.execute("""
        UPDATE site_settings
        SET sign_up_is_open = false,
            web_address = 'http://localhost:3000',
            songs_each_day = 10,
            operator = ''
    """)

    for name in ("sign_up_is_open", "web_address", "songs_each_day", "operator"):
        op.alter_column("site_settings", name, nullable=False)

    op.create_check_constraint(
        op.f("ck_site_settings_songs_each_day"),
        "site_settings",
        "songs_each_day BETWEEN 0 AND 100",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_site_settings_songs_each_day"), "site_settings")
    op.drop_column("site_settings", "contact_email")
    op.drop_column("site_settings", "operator")
    op.drop_column("site_settings", "songs_each_day")
    op.drop_column("site_settings", "web_address")
    op.drop_column("site_settings", "sign_up_is_open")
