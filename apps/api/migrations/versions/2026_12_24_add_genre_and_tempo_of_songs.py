import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "b1c0d64f2a7e"
down_revision: str | None = "44e7a691b464"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None

READY_IS_COMPLETE = "ck_songs_ready_is_complete"


def upgrade() -> None:
    op.add_column("songs", sa.Column("description", sa.String(), nullable=True))
    op.add_column(
        "songs",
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
            nullable=True,
        ),
    )
    op.add_column("songs", sa.Column("tempo", sa.Integer(), nullable=True))
    op.add_column("songs", sa.Column("sound_tags", postgresql.ARRAY(sa.String()), nullable=True))
    op.create_check_constraint(op.f("ck_songs_tempo"), "songs", "tempo BETWEEN 40 AND 220")
    op.drop_constraint(op.f(READY_IS_COMPLETE), "songs", type_="check")
    op.create_check_constraint(
        op.f(READY_IS_COMPLETE),
        "songs",
        "state <> 'ready' OR num_nulls(title, description, genre, tempo, sound_tags,"
        " file_name, service_song_id, real_length_ms) = 0",
    )


def downgrade() -> None:
    op.drop_constraint(op.f(READY_IS_COMPLETE), "songs", type_="check")
    op.create_check_constraint(
        op.f(READY_IS_COMPLETE),
        "songs",
        "state <> 'ready' OR num_nulls(title, file_name, service_song_id, real_length_ms) = 0",
    )
    op.drop_column("songs", "sound_tags")
    op.drop_column("songs", "tempo")
    op.drop_column("songs", "genre")
    op.drop_column("songs", "description")
