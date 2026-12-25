from datetime import UTC, datetime, timedelta
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.models import EmailLink, LinkKind
from app.core.errors import AppError
from app.core.security import is_signed, sign
from app.users.schemas import Role

INVITATION_LENGTH = timedelta(days=7)
SIGN_UP_LINK_LENGTH = timedelta(hours=24)
RESET_LINK_LENGTH = timedelta(minutes=30)

PAGES = {LinkKind.SIGN_UP: "sign-up", LinkKind.RESET: "reset-password"}
BYTES_OF_AN_ID = 16


class LinkEnded(AppError):
    status = HTTPStatus.GONE
    code = "link_ended"


def make_link_token(link: EmailLink) -> str:
    public_id = link.public_id.bytes

    return (public_id + sign(public_id)).hex()


def read_link_token(token: str) -> UUID:
    try:
        content = bytes.fromhex(token)
    except ValueError:
        raise LinkEnded from None

    public_id, signature = content[:BYTES_OF_AN_ID], content[BYTES_OF_AN_ID:]

    if not is_signed(public_id, signature):
        raise LinkEnded

    return UUID(bytes=public_id)


def write_link_address(web_address: str, link: EmailLink) -> str:
    return f"{web_address}/{PAGES[link.kind]}#{make_link_token(link)}"


def find_length(kind: LinkKind, role: Role | None) -> timedelta:
    match kind:
        case LinkKind.SIGN_UP:
            return SIGN_UP_LINK_LENGTH if role is None else INVITATION_LENGTH
        case LinkKind.RESET:
            return RESET_LINK_LENGTH


def add_link(session: Session, kind: LinkKind, email: str, role: Role | None = None) -> EmailLink:
    link = EmailLink(
        kind=kind, email=email, role=role, ends_at=datetime.now(UTC) + find_length(kind, role)
    )

    session.add(link)
    session.flush()

    return link


def is_open_link() -> sa.ColumnElement[bool]:
    return sa.and_(EmailLink.used_at.is_(None), EmailLink.ends_at > datetime.now(UTC))


def find_open_link(session: Session, kind: LinkKind, token: str) -> EmailLink:
    link = session.scalar(
        sa.select(EmailLink).where(
            EmailLink.public_id == read_link_token(token), EmailLink.kind == kind, is_open_link()
        )
    )

    if link is None:
        raise LinkEnded

    return link


def end_links(session: Session, kind: LinkKind, email: str) -> list[UUID]:
    links = session.scalars(
        sa.select(EmailLink)
        .where(EmailLink.kind == kind, EmailLink.email == email, is_open_link())
        .order_by(EmailLink.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).all()

    for link in links:
        link.used_at = datetime.now(UTC)

    return [link.public_id for link in links]


def use_link(session: Session, kind: LinkKind, token: str) -> EmailLink:
    link = find_open_link(session, kind, token)

    if link.public_id not in end_links(session, kind, link.email):
        raise LinkEnded

    return link
