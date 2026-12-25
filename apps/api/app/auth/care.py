from datetime import UTC, datetime, timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.models import EmailLink, LoginSession, WaitingMail
from app.core.database import engine

LONGEST_WAIT_OF_A_MAIL = timedelta(days=1)


def delete_ended_rows() -> None:
    now = datetime.now(UTC)
    is_ended_link = sa.or_(EmailLink.used_at.is_not(None), EmailLink.ends_at <= now)

    with Session(engine) as session, session.begin():
        session.execute(sa.delete(EmailLink).where(is_ended_link))
        session.execute(sa.delete(LoginSession).where(LoginSession.ends_at <= now))
        session.execute(
            sa.delete(WaitingMail).where(WaitingMail.created_at <= now - LONGEST_WAIT_OF_A_MAIL)
        )
