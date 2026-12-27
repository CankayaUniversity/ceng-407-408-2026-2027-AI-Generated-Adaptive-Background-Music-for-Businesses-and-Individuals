import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "8c41e7b05a92"
down_revision: str | None = "b5b3314e64c8"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None

USERS = sa.table("users", sa.column("id"), sa.column("language", sa.String()))


def name_after_the_first_tag(table_name: str, column_name: str) -> None:
    table = sa.table(
        table_name,
        sa.column("user_id"),
        sa.column("summary"),
        sa.column("tags", postgresql.ARRAY(sa.String())),
        sa.column(column_name, sa.String()),
    )

    tag = table.c.tags[1]
    letter = sa.func.left(tag, 1, type_=sa.String())

    capital = sa.case(
        (USERS.c.language == "tr", sa.func.upper(letter.collate("tr-x-icu"))),
        else_=sa.func.upper(letter),
    )

    op.execute(
        sa.update(table)
        .where(table.c.user_id == USERS.c.id, table.c.summary.is_not(None))
        .values({column_name: sa.func.concat(capital, sa.func.substr(tag, 2))})
    )


def upgrade() -> None:
    op.add_column("moods", sa.Column("name", sa.String(), nullable=True))
    op.add_column("plans", sa.Column("mood_name", sa.String(), nullable=True))

    name_after_the_first_tag("moods", "name")
    name_after_the_first_tag("plans", "mood_name")

    op.alter_column("moods", "name", nullable=False)


def downgrade() -> None:
    op.drop_column("plans", "mood_name")
    op.drop_column("moods", "name")
