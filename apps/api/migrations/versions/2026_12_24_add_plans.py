import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "8969233f2989"
down_revision: str | None = "c3a8f1d6724b"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "plans",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column(
            "state",
            sa.Enum("working", "ready", "failed", name="planstate", native_enum=False),
            nullable=False,
        ),
        sa.Column(
            "failure_reason",
            sa.Enum(
                "artist_name",
                "harmful_text",
                "unavailable",
                "other",
                name="failurereason",
                native_enum=False,
            ),
            nullable=True,
        ),
        sa.Column("last_work_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("valence", sa.Double(), nullable=False),
        sa.Column("texture", sa.Double(), nullable=False),
        sa.Column("energy", sa.Double(), nullable=False),
        sa.Column("summary", sa.String(), nullable=True),
        sa.Column("tags", postgresql.ARRAY(sa.String()), nullable=True),
        sa.Column("wish", sa.String(), nullable=False),
        sa.Column("length_ms", sa.Integer(), nullable=False),
        sa.Column("instrumental", sa.Boolean(), nullable=False),
        sa.Column(
            "title_language",
            sa.Enum("tr", "en", name="language", native_enum=False),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(state = 'failed') = (failure_reason IS NOT NULL)",
            name=op.f("ck_plans_only_failed_has_a_reason"),
        ),
        sa.CheckConstraint(
            "(state = 'working') = (ended_at IS NULL)", name=op.f("ck_plans_only_ended_has_an_end")
        ),
        sa.CheckConstraint("energy BETWEEN -1 AND 1", name=op.f("ck_plans_energy")),
        sa.CheckConstraint("length_ms BETWEEN 30000 AND 300000", name=op.f("ck_plans_length")),
        sa.CheckConstraint("texture BETWEEN -1 AND 1", name=op.f("ck_plans_texture")),
        sa.CheckConstraint("valence BETWEEN -1 AND 1", name=op.f("ck_plans_valence")),
        sa.ForeignKeyConstraint(
            ["last_work_id"],
            ["work.id"],
            name=op.f("fk_plans_last_work_id_work"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_plans_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_plans")),
        sa.UniqueConstraint("public_id", name=op.f("uq_plans_public_id")),
    )
    op.create_index(op.f("ix_plans_last_work_id"), "plans", ["last_work_id"], unique=False)
    op.create_index(
        op.f("ix_plans_user_id_created_at"), "plans", ["user_id", "created_at"], unique=False
    )
    op.create_table(
        "planned_songs",
        sa.Column("plan_id", sa.Integer(), nullable=False),
        sa.Column("number", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column(
            "genre",
            sa.Enum(
                "acoustic",
                "ambient",
                "anatolian",
                "bossa_nova",
                "classical",
                "electronic",
                "folk",
                "funk",
                "hip_hop",
                "house",
                "indie",
                "jazz",
                "lofi",
                "pop",
                "rock",
                "soul",
                name="genre",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("tempo", sa.Integer(), nullable=False),
        sa.Column("sound_tags", postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column("prompt", sa.String(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=True),
        sa.CheckConstraint("number BETWEEN 1 AND 5", name=op.f("ck_planned_songs_number")),
        sa.CheckConstraint("tempo BETWEEN 40 AND 220", name=op.f("ck_planned_songs_tempo")),
        sa.ForeignKeyConstraint(
            ["plan_id"],
            ["plans.id"],
            name=op.f("fk_planned_songs_plan_id_plans"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["song_id"],
            ["songs.id"],
            name=op.f("fk_planned_songs_song_id_songs"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("plan_id", "number", name=op.f("pk_planned_songs")),
    )
    op.create_index(op.f("ix_planned_songs_song_id"), "planned_songs", ["song_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_planned_songs_song_id"), table_name="planned_songs")
    op.drop_table("planned_songs")
    op.drop_index(op.f("ix_plans_user_id_created_at"), table_name="plans")
    op.drop_index(op.f("ix_plans_last_work_id"), table_name="plans")
    op.drop_table("plans")
