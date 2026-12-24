import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0303465d44a8"
down_revision: str | None = "e8ad6d4fb781"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "providers",
        sa.Column(
            "kind",
            sa.Enum("photo", "text", "music", name="providerkind", native_enum=False),
            nullable=False,
        ),
        sa.Column(
            "service",
            sa.Enum("openai_format", "elevenlabs", name="providerservice", native_enum=False),
            nullable=False,
        ),
        sa.Column("address", sa.String(), nullable=True),
        sa.Column("model", sa.String(), nullable=False),
        sa.Column(
            "extra_fields",
            postgresql.JSONB(none_as_null=True, astext_type=sa.Text()),
            nullable=True,
        ),
        sa.Column(
            "changed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(kind = 'music') = (service = 'elevenlabs')",
            name=op.f("ck_providers_service_fits_the_kind"),
        ),
        sa.CheckConstraint(
            "num_nulls(address, extra_fields) = CASE WHEN kind = 'music' THEN 2 ELSE 0 END",
            name=op.f("ck_providers_only_music_has_no_address"),
        ),
        sa.PrimaryKeyConstraint("kind", name=op.f("pk_providers")),
    )
    op.create_table(
        "site_settings",
        sa.Column("is_only_row", sa.Boolean(), nullable=False),
        sa.Column("monthly_budget", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.CheckConstraint("is_only_row", name=op.f("ck_site_settings_only_one_row")),
        sa.CheckConstraint("monthly_budget >= 0", name=op.f("ck_site_settings_monthly_budget")),
        sa.PrimaryKeyConstraint("is_only_row", name=op.f("pk_site_settings")),
    )


def downgrade() -> None:
    op.drop_table("site_settings")
    op.drop_table("providers")
