import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "e8ad6d4fb781"
down_revision: str | None = "8fba3e7cc633"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "songs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("request_id", sa.Uuid(), nullable=False),
        sa.Column(
            "state",
            sa.Enum(
                "waiting",
                "working",
                "ready",
                "canceled",
                "failed",
                "needs_review",
                name="songstate",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "failure_reason",
            sa.Enum(
                "artist_name", "harmful_text", "other", name="failurereason", native_enum=False
            ),
            nullable=True,
        ),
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
        sa.Column("title", sa.String(), nullable=True),
        sa.Column("prompt", sa.String(), nullable=True),
        sa.Column("service_song_id", sa.String(), nullable=True),
        sa.Column("file_name", sa.String(), nullable=True),
        sa.Column("real_length_ms", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "(state = 'failed') = (failure_reason IS NOT NULL)",
            name=op.f("ck_songs_only_failed_has_a_reason"),
        ),
        sa.CheckConstraint(
            "(state IN ('waiting', 'working')) = (ended_at IS NULL)",
            name=op.f("ck_songs_only_ended_has_an_end"),
        ),
        sa.CheckConstraint(
            "state <> 'ready' OR num_nulls(title, file_name, service_song_id, real_length_ms) = 0",
            name=op.f("ck_songs_ready_is_complete"),
        ),
        sa.CheckConstraint("energy BETWEEN -1 AND 1", name=op.f("ck_songs_energy")),
        sa.CheckConstraint("length_ms BETWEEN 30000 AND 300000", name=op.f("ck_songs_length")),
        sa.CheckConstraint("texture BETWEEN -1 AND 1", name=op.f("ck_songs_texture")),
        sa.CheckConstraint("valence BETWEEN -1 AND 1", name=op.f("ck_songs_valence")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_songs")),
        sa.UniqueConstraint("public_id", name=op.f("uq_songs_public_id")),
        sa.UniqueConstraint("request_id", name=op.f("uq_songs_request_id")),
    )
    op.create_table(
        "work",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind", sa.Enum("plan", "music", name="workkind", native_enum=False), nullable=False
        ),
        sa.Column("service", sa.String(), nullable=False),
        sa.Column("model", sa.String(), nullable=False),
        sa.Column("cost", sa.Numeric(precision=10, scale=4), nullable=True),
        sa.Column(
            "result",
            sa.Enum("succeeded", "failed", "unknown", name="workresult", native_enum=False),
            nullable=True,
        ),
        sa.Column(
            "error",
            sa.Enum(
                "busy",
                "unreachable",
                "refused",
                "prompt_refused",
                "result_unknown",
                "interrupted",
                "wrong_audio",
                name="workerror",
                native_enum=False,
            ),
            nullable=True,
        ),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "(coalesce(result, 'succeeded') = 'succeeded') = (error IS NULL)",
            name=op.f("ck_work_only_a_problem_has_an_error"),
        ),
        sa.CheckConstraint(
            "(ended_at IS NULL) = (result IS NULL)", name=op.f("ck_work_only_ended_has_a_result")
        ),
        sa.CheckConstraint("cost >= 0", name=op.f("ck_work_cost")),
        sa.ForeignKeyConstraint(["song_id"], ["songs.id"], name=op.f("fk_work_song_id_songs")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_work")),
    )
    op.create_index(op.f("ix_work_song_id"), "work", ["song_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_work_song_id"), table_name="work")
    op.drop_table("work")
    op.drop_table("songs")
