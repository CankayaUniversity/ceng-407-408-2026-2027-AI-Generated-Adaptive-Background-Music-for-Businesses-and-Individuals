from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.links import add_link
from app.auth.models import EmailLink, LinkKind, LoginSession, MailKind, WaitingMail
from app.auth.tasks import delete_ended_links_and_sessions
from app.core.database import engine
from app.core.language import Language
from app.users.models import User
from tests.samples import save, sign_in

NOW = datetime.now(UTC)
YESTERDAY = NOW - timedelta(days=1, minutes=1)


def add_links(**changes: object) -> None:
    with Session(engine) as session, session.begin():
        for name, value in changes.items():
            link = add_link(session, LinkKind.SIGN_UP, f"{name}@example.com")
            setattr(link, name, value)

        add_link(session, LinkKind.SIGN_UP, "open@example.com")


def add_mail(email: str, created_at: datetime) -> None:
    save(
        WaitingMail(
            kind=MailKind.ACCOUNT_DELETED,
            email=email,
            language=Language.TURKISH,
            created_at=created_at,
        )
    )


@pytest.mark.usefixtures("empty_queue")
def test_ended_links_sessions_and_old_mails_go_at_night(
    user: User,
    start_periodic_task: Callable[[str], None],
    run_waiting_tasks: Callable[[], None],
) -> None:
    add_links(used_at=NOW, ends_at=NOW)
    add_mail("old@example.com", YESTERDAY)
    add_mail("new@example.com", NOW)
    sign_in(user)

    with engine.begin() as connection:
        connection.execute(sa.update(LoginSession).values(ends_at=NOW))

    kept = sign_in(user)

    start_periodic_task(delete_ended_links_and_sessions.name)
    run_waiting_tasks()

    with Session(engine) as session:
        assert session.scalars(sa.select(EmailLink.email)).all() == ["open@example.com"]
        assert session.scalars(sa.select(WaitingMail.email)).all() == ["new@example.com"]
        assert len(session.scalars(sa.select(LoginSession)).all()) == 1

    assert kept.get("/api/users/me").status_code == 200
