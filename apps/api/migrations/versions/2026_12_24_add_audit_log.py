import sqlalchemy as sa
from alembic import op

revision: str = "15913a800524"
down_revision: str | None = "79288c929e24"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "audit_log",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "made_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("admin_public_id", sa.Uuid(), nullable=False),
        sa.Column("admin", sa.String(), nullable=False),
        sa.Column(
            "action",
            sa.Enum(
                "change_provider",
                "test_provider",
                "change_budget",
                "change_site_choices",
                "change_mail_account",
                "send_test_mail",
                "invite_person",
                "delete_invitation",
                "change_role",
                "block_account",
                "unblock_account",
                "delete_account",
                "decide_report",
                name="auditaction",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("target", sa.String(), nullable=False),
        sa.CheckConstraint("target ~ '^[a-z0-9_-]{1,36}$'", name=op.f("ck_audit_log_target")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_audit_log")),
    )
    op.execute("""
        CREATE FUNCTION refuse_changes() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            RAISE EXCEPTION '% accepts only new rows', TG_TABLE_NAME;
        END
        $$
    """)
    op.execute("""
        CREATE TRIGGER only_new_rows
        BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
        FOR EACH STATEMENT EXECUTE FUNCTION refuse_changes()
    """)


def downgrade() -> None:
    op.drop_table("audit_log")
    op.execute("DROP FUNCTION refuse_changes()")
