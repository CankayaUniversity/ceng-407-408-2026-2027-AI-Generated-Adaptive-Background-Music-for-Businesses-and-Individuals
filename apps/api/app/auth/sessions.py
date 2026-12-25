from datetime import UTC, datetime, timedelta
from uuid import UUID

import sqlalchemy as sa
from fastapi import Request, Response
from sqlalchemy.orm import Session

from app.auth.devices import find_browser, find_system
from app.auth.models import LoginSession
from app.auth.schemas import Device
from app.auth.tokens import hash_token, make_token
from app.core.errors import NotFound
from app.users.models import User

SESSION_COOKIE = "session"
SESSION_LENGTH = timedelta(days=30)
TIME_BETWEEN_RENEWALS = timedelta(hours=1)


def send_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(SESSION_LENGTH.total_seconds()),
        httponly=True,
        secure=True,
        samesite="lax",
    )


def start_session(session: Session, user: User, request: Request, response: Response) -> None:
    token = make_token()
    user_agent = request.headers.get("user-agent", "")
    now = datetime.now(UTC)

    session.add(
        LoginSession(
            user_id=user.id,
            token_hash=hash_token(token),
            browser=find_browser(user_agent),
            system=find_system(user_agent),
            last_used_at=now,
            ends_at=now + SESSION_LENGTH,
        )
    )

    session.commit()

    send_cookie(response, token)


def find_session(session: Session, request: Request) -> LoginSession | None:
    token = request.cookies.get(SESSION_COOKIE)

    if token is None:
        return None

    return session.scalar(
        sa.select(LoginSession).where(
            LoginSession.token_hash == hash_token(token), LoginSession.ends_at > datetime.now(UTC)
        )
    )


def renew_session(
    session: Session, login: LoginSession, request: Request, response: Response
) -> None:
    now = datetime.now(UTC)

    if now - login.last_used_at < TIME_BETWEEN_RENEWALS:
        return

    session.execute(
        sa.update(LoginSession)
        .where(LoginSession.id == login.id)
        .values(last_used_at=now, ends_at=now + SESSION_LENGTH)
    )

    session.commit()

    send_cookie(response, request.cookies[SESSION_COOKIE])


def find_own_token(request: Request) -> bytes:
    return hash_token(request.cookies[SESSION_COOKIE])


def delete_cookie(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, httponly=True, secure=True, samesite="lax")


def end_session(session: Session, request: Request, response: Response) -> None:
    is_own = LoginSession.token_hash == find_own_token(request)

    session.execute(sa.delete(LoginSession).where(is_own))
    session.commit()

    delete_cookie(response)


def find_devices(session: Session, user: User, request: Request) -> list[Device]:
    own_token = find_own_token(request)

    logins = session.scalars(
        sa.select(LoginSession)
        .where(LoginSession.user_id == user.id, LoginSession.ends_at > datetime.now(UTC))
        .order_by(LoginSession.last_used_at.desc(), LoginSession.id.desc())
    )

    return [
        Device(
            id=login.public_id,
            browser=login.browser,
            system=login.system,
            last_used_at=login.last_used_at,
            is_this_one=login.token_hash == own_token,
        )
        for login in logins
    ]


def end_session_of_device(session: Session, user: User, device_id: UUID) -> None:
    ended = session.scalar(
        sa.delete(LoginSession)
        .where(LoginSession.user_id == user.id, LoginSession.public_id == device_id)
        .returning(LoginSession.id)
    )

    if ended is None:
        raise NotFound

    session.commit()


def end_all_sessions(session: Session, user: User) -> None:
    session.execute(sa.delete(LoginSession).where(LoginSession.user_id == user.id))


def end_other_sessions(session: Session, user: User, request: Request) -> None:
    session.execute(
        sa.delete(LoginSession).where(
            LoginSession.user_id == user.id, LoginSession.token_hash != find_own_token(request)
        )
    )
