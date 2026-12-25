import sqlalchemy as sa
from alembic import op

revision: str = "c3f0a6d2b917"
down_revision: str | None = "7d2576a19aa9"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.execute(r"""
        CREATE FUNCTION search_form(words text) RETURNS text
        LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
        RETURN casefold(
            regexp_replace(
                regexp_replace(normalize(words, NFKD), '[\u0300-\u036f]', '', 'g'),
                '\u0131', 'i', 'g'
            ) COLLATE pg_unicode_fast
        )
    """)
    op.execute("""
        CREATE FUNCTION search_form_of_list(words text[]) RETURNS text
        LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
        RETURN search_form(array_to_string(words, chr(10)))
    """)

    op.add_column(
        "songs",
        sa.Column(
            "search_title",
            sa.String(),
            sa.Computed("search_form(title::text)", persisted=True),
            nullable=True,
        ),
    )
    op.add_column(
        "songs",
        sa.Column(
            "search_tags",
            sa.String(),
            sa.Computed("search_form_of_list(sound_tags::text[])", persisted=True),
            nullable=True,
        ),
    )
    op.add_column(
        "playlists",
        sa.Column(
            "search_title",
            sa.String(),
            sa.Computed("search_form(title::text)", persisted=True),
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "search_name",
            sa.String(),
            sa.Computed("search_form(name::text)", persisted=True),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "search_name")
    op.drop_column("playlists", "search_title")
    op.drop_column("songs", "search_tags")
    op.drop_column("songs", "search_title")

    op.execute("DROP FUNCTION search_form_of_list(text[])")
    op.execute("DROP FUNCTION search_form(text)")
