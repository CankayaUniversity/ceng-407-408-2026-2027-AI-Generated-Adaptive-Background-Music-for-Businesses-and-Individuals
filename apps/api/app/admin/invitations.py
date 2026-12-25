from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction
from app.admin.schemas import Invitation, MadeInvitation, NewInvitation
from app.admin.service import find_site_choices
from app.auth.invitations import add_invitation_of_admin, is_open_invitation
from app.auth.links import write_link_address
from app.auth.mails import mail_later
from app.auth.models import EmailLink, MailKind
from app.core.errors import NotFound
from app.users.models import User


def find_invitations(session: Session) -> list[Invitation]:
    links = session.scalars(
        sa.select(EmailLink)
        .where(is_open_invitation())
        .order_by(EmailLink.created_at.desc(), EmailLink.id.desc())
    )

    return [make_invitation(link) for link in links]


def make_invitation(link: EmailLink) -> Invitation:
    return Invitation.model_validate(
        {
            "id": link.public_id,
            "email": link.email,
            "role": link.role,
            "created_at": link.created_at,
            "ends_at": link.ends_at,
        }
    )


def create_invitation(session: Session, admin: User, wanted: NewInvitation) -> MadeInvitation:
    link = add_invitation_of_admin(session, admin, wanted.email, wanted.role)
    was_mailed = mail_later(session, MailKind.INVITATION, link.email, admin.language, link)

    record_action(session, admin, AuditAction.INVITE_PERSON, link.public_id)

    made = MadeInvitation(
        **make_invitation(link).model_dump(),
        link=write_link_address(find_site_choices(session).web_address, link),
        was_mailed=was_mailed,
    )

    session.commit()

    return made


def remove_invitation(session: Session, admin: User, public_id: UUID) -> None:
    link = session.scalar(
        sa.select(EmailLink)
        .where(EmailLink.public_id == public_id, is_open_invitation())
        .with_for_update()
    )

    if link is None:
        raise NotFound

    session.delete(link)

    record_action(session, admin, AuditAction.DELETE_INVITATION, public_id)

    session.commit()
