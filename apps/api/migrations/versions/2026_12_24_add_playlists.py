import sqlalchemy as sa
from alembic import op

revision: str = "7d2576a19aa9"
down_revision: str | None = "8969233f2989"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "playlists",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("first_maker_id", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.String(), nullable=False),
        sa.Column(
            "visibility",
            sa.Enum("private", "unlisted", "public", name="visibility", native_enum=False),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("hidden_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["first_maker_id"],
            ["users.id"],
            name=op.f("fk_playlists_first_maker_id_users"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_playlists_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_playlists")),
        sa.UniqueConstraint("public_id", name=op.f("uq_playlists_public_id")),
    )
    op.create_index(
        op.f("ix_playlists_first_maker_id"), "playlists", ["first_maker_id"], unique=False
    )
    op.create_index(
        op.f("ix_playlists_user_id_created_at"),
        "playlists",
        ["user_id", "created_at"],
        unique=False,
    )
    op.create_table(
        "playlist_saves",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("playlist_id", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["playlist_id"],
            ["playlists.id"],
            name=op.f("fk_playlist_saves_playlist_id_playlists"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_playlist_saves_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", "playlist_id", name=op.f("pk_playlist_saves")),
    )
    op.create_index(
        op.f("ix_playlist_saves_playlist_id"), "playlist_saves", ["playlist_id"], unique=False
    )
    op.create_table(
        "playlist_songs",
        sa.Column("playlist_id", sa.Integer(), nullable=False),
        sa.Column("song_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.CheckConstraint("position BETWEEN 0 AND 199", name=op.f("ck_playlist_songs_position")),
        sa.ForeignKeyConstraint(
            ["playlist_id"],
            ["playlists.id"],
            name=op.f("fk_playlist_songs_playlist_id_playlists"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["song_id"],
            ["songs.id"],
            name=op.f("fk_playlist_songs_song_id_songs"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("playlist_id", "song_id", name=op.f("pk_playlist_songs")),
        sa.UniqueConstraint(
            "playlist_id", "position", name=op.f("uq_playlist_songs_playlist_id_position")
        ),
    )
    op.create_index(op.f("ix_playlist_songs_song_id"), "playlist_songs", ["song_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_playlist_songs_song_id"), table_name="playlist_songs")
    op.drop_table("playlist_songs")
    op.drop_index(op.f("ix_playlist_saves_playlist_id"), table_name="playlist_saves")
    op.drop_table("playlist_saves")
    op.drop_index(op.f("ix_playlists_user_id_created_at"), table_name="playlists")
    op.drop_index(op.f("ix_playlists_first_maker_id"), table_name="playlists")
    op.drop_table("playlists")
