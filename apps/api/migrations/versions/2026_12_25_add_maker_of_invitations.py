import sqlalchemy as sa
from alembic import op

revision: str = "61822bf2d7ef"
down_revision: str | None = "f277d3971c98"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("email_links", sa.Column("made_by_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_email_links_made_by_id"), "email_links", ["made_by_id"], unique=False)
    op.create_foreign_key(
        op.f("fk_email_links_made_by_id_users"),
        "email_links",
        "users",
        ["made_by_id"],
        ["id"],
        ondelete="CASCADE",
    )

    op.execute(
        "UPDATE email_links SET made_by_id = users.id"
        " FROM audit_log JOIN users ON users.public_id = audit_log.admin_public_id"
        " WHERE audit_log.action = 'invite_person'"
        " AND audit_log.target = email_links.public_id::text"
    )

    op.create_check_constraint(
        op.f("ck_email_links_only_an_invitation_has_a_maker"),
        "email_links",
        "made_by_id IS NULL OR role IS NOT NULL",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("fk_email_links_made_by_id_users"), "email_links", type_="foreignkey")
    op.drop_index(op.f("ix_email_links_made_by_id"), table_name="email_links")
    op.drop_column("email_links", "made_by_id")
