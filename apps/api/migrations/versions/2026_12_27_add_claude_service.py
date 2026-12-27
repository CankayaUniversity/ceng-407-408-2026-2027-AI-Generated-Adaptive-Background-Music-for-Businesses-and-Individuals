import sqlalchemy as sa
from alembic import op

revision: str = "6a2e9c4d7b18"
down_revision: str | None = "3d9b5f7a1c46"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None

providers = sa.table("providers", sa.column("kind", sa.String), sa.column("service", sa.String))
saved_keys = sa.table("saved_keys", sa.column("name", sa.String))


def upgrade() -> None:
    op.drop_constraint(op.f("ck_providers_only_music_has_no_address"), "providers")

    op.create_check_constraint(
        op.f("ck_providers_only_the_openai_format_has_an_address"),
        "providers",
        "(service = 'openai_format') = (address IS NOT NULL)",
    )
    op.create_check_constraint(
        op.f("ck_providers_only_music_has_no_extra_fields"),
        "providers",
        "(kind = 'music') = (extra_fields IS NULL)",
    )


def downgrade() -> None:
    kinds_with_claude = sa.select(providers.c.kind).where(providers.c.service == "anthropic")

    op.execute(sa.delete(saved_keys).where(saved_keys.c.name.in_(kinds_with_claude)))
    op.execute(sa.delete(providers).where(providers.c.service == "anthropic"))

    op.drop_constraint(op.f("ck_providers_only_music_has_no_extra_fields"), "providers")
    op.drop_constraint(op.f("ck_providers_only_the_openai_format_has_an_address"), "providers")

    op.create_check_constraint(
        op.f("ck_providers_only_music_has_no_address"),
        "providers",
        "num_nulls(address, extra_fields) = CASE WHEN kind = 'music' THEN 2 ELSE 0 END",
    )
