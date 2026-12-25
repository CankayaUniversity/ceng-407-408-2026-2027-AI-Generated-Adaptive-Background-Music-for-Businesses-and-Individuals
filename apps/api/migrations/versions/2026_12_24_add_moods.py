import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "2d9df66f069c"
down_revision: str | None = "ae00c9e3132f"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "moods",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("public_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column(
            "source",
            sa.Enum("photo", "words", name="moodsource", native_enum=False),
            nullable=False,
        ),
        sa.Column("summary", sa.String(), nullable=False),
        sa.Column("tags", postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column(
            "activity",
            sa.Enum("quiet", "moderate", "busy", name="activity", native_enum=False),
            nullable=False,
        ),
        sa.Column("valence", sa.Double(), nullable=False),
        sa.Column("texture", sa.Double(), nullable=False),
        sa.Column("energy", sa.Double(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("energy BETWEEN -1 AND 1", name=op.f("ck_moods_energy")),
        sa.CheckConstraint("texture BETWEEN -1 AND 1", name=op.f("ck_moods_texture")),
        sa.CheckConstraint("valence BETWEEN -1 AND 1", name=op.f("ck_moods_valence")),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_moods_user_id_users"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_moods")),
        sa.UniqueConstraint("public_id", name=op.f("uq_moods_public_id")),
    )
    op.create_index(
        op.f("ix_moods_user_id_created_at"), "moods", ["user_id", "created_at"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_moods_user_id_created_at"), table_name="moods")
    op.drop_table("moods")
