from secrets import token_hex

import sqlalchemy as sa
from alembic import op

revision: str = "c41d7a9e02b6"
down_revision: str | None = "6a2e9c4d7b18"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    admin_door = op.create_table(
        "admin_door",
        sa.Column("is_only_row", sa.Boolean(), nullable=False),
        sa.Column("word", sa.String(length=16), nullable=False),
        sa.CheckConstraint("is_only_row", name=op.f("ck_admin_door_only_one_row")),
        sa.CheckConstraint("word ~ '^[a-z0-9]{16}$'", name=op.f("ck_admin_door_word")),
        sa.PrimaryKeyConstraint("is_only_row", name=op.f("pk_admin_door")),
    )

    op.bulk_insert(admin_door, [{"is_only_row": True, "word": token_hex(8)}])


def downgrade() -> None:
    op.drop_table("admin_door")
