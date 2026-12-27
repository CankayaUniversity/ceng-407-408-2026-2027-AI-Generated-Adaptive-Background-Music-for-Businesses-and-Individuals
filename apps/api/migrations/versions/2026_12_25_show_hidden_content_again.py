from alembic import op

revision: str = "5d0e9b7a3c14"
down_revision: str | None = "c41d7a9e02b6"
branch_labels: tuple[str, ...] | None = None
depends_on: str | None = None

ONLY_CONTENT_IS_SHOWN = "ck_reports_only_content_is_shown"
NEWS_OF_CONTENT_HAS_CONTENT = "ck_notifications_news_of_content_has_content"


def upgrade() -> None:
    op.create_check_constraint(
        op.f(NEWS_OF_CONTENT_HAS_CONTENT),
        "notifications",
        "kind NOT IN ('content_hidden', 'content_shown')"
        " OR num_nonnulls(song_id, playlist_public_id) = 1",
    )

    op.create_check_constraint(
        op.f(ONLY_CONTENT_IS_SHOWN),
        "reports",
        "decision <> 'show' OR kind IN ('song', 'playlist')",
    )


def downgrade() -> None:
    op.execute(
        "UPDATE notifications SET kind = 'report_decided' WHERE kind IN"
        " ('report_accepted', 'report_refused', 'content_hidden', 'content_shown', 'question_read')"
    )
    op.execute("UPDATE reports SET decision = 'keep' WHERE decision = 'show'")

    op.drop_constraint(op.f(NEWS_OF_CONTENT_HAS_CONTENT), "notifications", type_="check")

    op.drop_constraint(op.f(ONLY_CONTENT_IS_SHOWN), "reports", type_="check")
