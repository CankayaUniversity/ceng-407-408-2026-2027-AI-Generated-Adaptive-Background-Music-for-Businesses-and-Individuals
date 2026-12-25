import sqlalchemy as sa
from alembic import op

revision: str = "67b0d687ed3c"
down_revision: str | None = "86ddbfe3956f"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "mail_server",
        sa.Column("is_only_row", sa.Boolean(), nullable=False),
        sa.Column("server", sa.String(), nullable=False),
        sa.Column("port", sa.Integer(), nullable=False),
        sa.Column(
            "security",
            sa.Enum("none", "starttls", "tls", name="mailsecurity", native_enum=False),
            nullable=False,
        ),
        sa.Column("sender", sa.String(), nullable=False),
        sa.Column("username", sa.String(), nullable=True),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("is_only_row", name=op.f("ck_mail_server_only_one_row")),
        sa.CheckConstraint("port BETWEEN 1 AND 65535", name=op.f("ck_mail_server_port")),
        sa.PrimaryKeyConstraint("is_only_row", name=op.f("pk_mail_server")),
    )


def downgrade() -> None:
    op.drop_table("mail_server")
