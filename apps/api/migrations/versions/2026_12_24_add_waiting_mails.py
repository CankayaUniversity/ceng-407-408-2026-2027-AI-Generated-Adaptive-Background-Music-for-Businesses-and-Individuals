import sqlalchemy as sa
from alembic import op

revision: str = "f97760915427"
down_revision: str | None = "67b0d687ed3c"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "waiting_mails",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("link_id", sa.Integer(), nullable=True),
        sa.Column(
            "kind",
            sa.Enum(
                "invitation",
                "sign_up_link",
                "has_account",
                "reset_link",
                "login_changed",
                "account_deleted",
                "test",
                name="mailkind",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("email", sa.String(), nullable=False),
        sa.Column(
            "language", sa.Enum("tr", "en", name="language", native_enum=False), nullable=False
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "CASE WHEN kind IN ('invitation', 'sign_up_link', 'reset_link')"
            " THEN link_id IS NOT NULL"
            " ELSE link_id IS NULL AND kind IN ('login_changed', 'account_deleted') END",
            name=op.f("ck_waiting_mails_only_a_mail_about_a_link_has_a_link"),
        ),
        sa.CheckConstraint(
            "email = lower(email)", name=op.f("ck_waiting_mails_email_in_lower_case")
        ),
        sa.ForeignKeyConstraint(
            ["link_id"],
            ["email_links.id"],
            name=op.f("fk_waiting_mails_link_id_email_links"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_waiting_mails")),
    )
    op.create_index(op.f("ix_waiting_mails_link_id"), "waiting_mails", ["link_id"], unique=False)
    op.drop_constraint(op.f("uq_email_links_token_hash"), "email_links", type_="unique")
    op.drop_column("email_links", "token_hash")


def downgrade() -> None:
    op.drop_index(op.f("ix_waiting_mails_link_id"), table_name="waiting_mails")
    op.drop_table("waiting_mails")

    op.execute("DELETE FROM email_links")
    op.add_column("email_links", sa.Column("token_hash", sa.LargeBinary(), nullable=False))
    op.create_unique_constraint(op.f("uq_email_links_token_hash"), "email_links", ["token_hash"])
