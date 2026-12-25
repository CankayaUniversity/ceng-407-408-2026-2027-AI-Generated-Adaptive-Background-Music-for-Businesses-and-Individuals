import sqlalchemy as sa
from alembic import op

revision: str = "2eb3d61dbea3"
down_revision: str | None = "c3f0a6d2b917"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "reports",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("reporter_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind",
            sa.Enum("song", "playlist", "person", "question", name="reportkind", native_enum=False),
            nullable=False,
        ),
        sa.Column(
            "reason",
            sa.Enum(
                "copyright", "harmful", "spam", "other", name="reportreason", native_enum=False
            ),
            nullable=False,
        ),
        sa.Column("words", sa.String(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=True),
        sa.Column("person_id", sa.Integer(), nullable=True),
        sa.Column("playlist_public_id", sa.Uuid(), nullable=True),
        sa.Column("playlist_title", sa.String(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "decision",
            sa.Enum("keep", "hide", name="reportdecision", native_enum=False),
            nullable=True,
        ),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "(kind = 'person') = (person_id IS NOT NULL)",
            name=op.f("ck_reports_person_fits_the_kind"),
        ),
        sa.CheckConstraint(
            "(kind = 'playlist') = (playlist_public_id IS NOT NULL)",
            name=op.f("ck_reports_playlist_fits_the_kind"),
        ),
        sa.CheckConstraint(
            "(kind = 'song') = (song_id IS NOT NULL)", name=op.f("ck_reports_song_fits_the_kind")
        ),
        sa.CheckConstraint(
            "decision <> 'hide' OR kind <> 'question'",
            name=op.f("ck_reports_question_is_never_hidden"),
        ),
        sa.CheckConstraint(
            "kind <> 'question' OR words <> ''", name=op.f("ck_reports_question_has_words")
        ),
        sa.CheckConstraint(
            "(decision IS NULL) = (decided_at IS NULL)",
            name=op.f("ck_reports_only_decided_has_a_time"),
        ),
        sa.CheckConstraint(
            "(playlist_public_id IS NULL) = (playlist_title IS NULL)",
            name=op.f("ck_reports_playlist_is_complete"),
        ),
        sa.ForeignKeyConstraint(
            ["person_id"], ["users.id"], name=op.f("fk_reports_person_id_users"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["reporter_id"],
            ["users.id"],
            name=op.f("fk_reports_reporter_id_users"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["song_id"], ["songs.id"], name=op.f("fk_reports_song_id_songs"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reports")),
        sa.UniqueConstraint("public_id", name=op.f("uq_reports_public_id")),
    )
    op.create_index(op.f("ix_reports_person_id"), "reports", ["person_id"], unique=False)
    op.create_index(op.f("ix_reports_reporter_id"), "reports", ["reporter_id"], unique=False)
    op.create_index(op.f("ix_reports_song_id"), "reports", ["song_id"], unique=False)
    op.create_index(
        "uq_reports_open_person_id",
        "reports",
        ["reporter_id", "person_id"],
        unique=True,
        postgresql_where=sa.text("decided_at IS NULL"),
    )
    op.create_index(
        "uq_reports_open_playlist_public_id",
        "reports",
        ["reporter_id", "playlist_public_id"],
        unique=True,
        postgresql_where=sa.text("decided_at IS NULL"),
    )
    op.create_index(
        "uq_reports_open_song_id",
        "reports",
        ["reporter_id", "song_id"],
        unique=True,
        postgresql_where=sa.text("decided_at IS NULL"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_reports_open_song_id",
        table_name="reports",
        postgresql_where=sa.text("decided_at IS NULL"),
    )
    op.drop_index(
        "uq_reports_open_playlist_public_id",
        table_name="reports",
        postgresql_where=sa.text("decided_at IS NULL"),
    )
    op.drop_index(
        "uq_reports_open_person_id",
        table_name="reports",
        postgresql_where=sa.text("decided_at IS NULL"),
    )
    op.drop_index(op.f("ix_reports_song_id"), table_name="reports")
    op.drop_index(op.f("ix_reports_reporter_id"), table_name="reports")
    op.drop_index(op.f("ix_reports_person_id"), table_name="reports")
    op.drop_table("reports")
