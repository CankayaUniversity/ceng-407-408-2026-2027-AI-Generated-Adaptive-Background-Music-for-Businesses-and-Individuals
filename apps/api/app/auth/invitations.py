from http import HTTPStatus

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.access import NotAllowed
from app.auth.links import add_link, is_open_link
from app.auth.mails import has_account
from app.auth.models import EmailLink, LinkKind
from app.core.errors import AppError
from app.users.models import User
from app.users.schemas import Role
from app.users.service import lock_person


class EmailHasAccount(AppError):
    status = HTTPStatus.CONFLICT
    code = "email_has_account"


def is_open_invitation() -> sa.ColumnElement[bool]:
    return sa.and_(EmailLink.role.is_not(None), is_open_link())


def add_invitation(session: Session, email: str, role: Role) -> EmailLink:
    if has_account(session, email):
        raise EmailHasAccount

    session.execute(sa.delete(EmailLink).where(EmailLink.email == email, is_open_invitation()))

    return add_link(session, LinkKind.SIGN_UP, email, role)


def add_invitation_of_admin(session: Session, admin: User, email: str, role: Role) -> EmailLink:
    maker = lock_person(session, admin.id)

    if maker.role is not Role.ADMIN or maker.block_reason is not None:
        raise NotAllowed

    link = add_invitation(session, email, role)
    link.made_by_id = maker.id

    return link


def end_invitations_of_admin(session: Session, admin: User) -> None:
    session.execute(
        sa.delete(EmailLink).where(EmailLink.made_by_id == admin.id, is_open_invitation())
    )
