import sqlalchemy as sa
from alembic import op

revision: str = "3d9b5f7a1c46"
down_revision: str | None = "8c41e7b05a92"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def move_questions_to_work() -> None:
    op.add_column("work", sa.Column("plan_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_work_plan_id"), "work", ["plan_id"])
    op.create_foreign_key(
        op.f("fk_work_plan_id_plans"), "work", "plans", ["plan_id"], ["id"], ondelete="SET NULL"
    )

    op.execute("UPDATE work SET plan_id = plans.id FROM plans WHERE plans.last_work_id = work.id")

    op.drop_column("plans", "last_work_id")


def move_questions_to_plans() -> None:
    op.add_column("plans", sa.Column("last_work_id", sa.Integer(), nullable=True))
    op.create_index(op.f("ix_plans_last_work_id"), "plans", ["last_work_id"])
    op.create_foreign_key(
        op.f("fk_plans_last_work_id_work"),
        "plans",
        "work",
        ["last_work_id"],
        ["id"],
        ondelete="SET NULL",
    )

    op.execute(
        "UPDATE plans SET last_work_id = "
        "(SELECT max(work.id) FROM work WHERE work.plan_id = plans.id)"
    )

    op.drop_column("work", "plan_id")


def upgrade() -> None:
    for table in ("songs", "planned_songs"):
        op.add_column(table, sa.Column("recipe", sa.String(), nullable=True))
        op.add_column(table, sa.Column("lead", sa.String(), nullable=True))

    op.add_column("songs", sa.Column("new_description", sa.String(), nullable=True))

    op.create_check_constraint(
        op.f("ck_songs_only_a_planned_song_changes"),
        "songs",
        "new_description IS NULL OR prompt IS NOT NULL",
    )

    move_questions_to_work()


def downgrade() -> None:
    move_questions_to_plans()

    op.execute(
        "UPDATE songs SET wish = new_description, new_description = NULL, prompt = NULL, "
        "description = NULL, genre = NULL, tempo = NULL, sound_tags = NULL "
        "WHERE new_description IS NOT NULL"
    )

    op.drop_column("songs", "new_description")

    for table in ("planned_songs", "songs"):
        op.drop_column(table, "lead")
        op.drop_column(table, "recipe")
