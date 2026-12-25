import sqlalchemy as sa
from alembic import op

revision: str = "c3a8f1d6724b"
down_revision: str | None = "2d9df66f069c"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_index(
        "ix_songs_ready",
        "songs",
        ["ended_at"],
        unique=False,
        postgresql_where=sa.text("state = 'ready'"),
    )
    op.create_index(
        "ix_songs_open",
        "songs",
        ["state", "id"],
        unique=False,
        postgresql_where=sa.text("state IN ('waiting', 'working')"),
    )
    op.add_column("work", sa.Column("user_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_work_user_id"), "work", ["user_id"], unique=False)
    op.create_foreign_key(
        op.f("fk_work_user_id_users"), "work", "users", ["user_id"], ["id"], ondelete="SET NULL"
    )


def downgrade() -> None:
    op.drop_constraint(op.f("fk_work_user_id_users"), "work", type_="foreignkey")
    op.drop_index(op.f("ix_work_user_id"), table_name="work")
    op.drop_column("work", "user_id")
    op.drop_index(
        "ix_songs_open",
        table_name="songs",
        postgresql_where=sa.text("state IN ('waiting', 'working')"),
    )
    op.drop_index("ix_songs_ready", table_name="songs", postgresql_where=sa.text("state = 'ready'"))
