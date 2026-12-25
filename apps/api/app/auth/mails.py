import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.mail import has_mail_account
from app.admin.service import find_site_choices
from app.auth import tasks
from app.auth.letters import write_letter
from app.auth.links import is_open_link, write_link_address
from app.auth.models import EmailLink, MailKind, WaitingMail
from app.clients.mail import Mail, MailSender
from app.core.database import Connect, engine
from app.core.language import Language
from app.core.queue import add_task
from app.users.models import User


def mail_later(
    session: Session, kind: MailKind, email: str, language: Language, link: EmailLink | None = None
) -> bool:
    if not has_mail_account(session):
        return False

    mail = WaitingMail(
        kind=kind, email=email, language=language, link_id=None if link is None else link.id
    )

    session.add(mail)
    session.flush()

    add_task(session, tasks.send_waiting_mail, mail_id=mail.id)

    return True


def has_account(session: Session, email: str) -> bool:
    return session.scalar(sa.select(sa.exists().where(User.email == email))) is True


def write_mail_about_a_link(session: Session, mail: WaitingMail) -> Mail | None:
    link = session.scalar(sa.select(EmailLink).where(EmailLink.id == mail.link_id, is_open_link()))

    if link is None:
        return None

    web_address = find_site_choices(session).web_address
    is_known = has_account(session, mail.email)

    if mail.kind is MailKind.RESET_LINK and not is_known:
        return None

    if mail.kind is MailKind.SIGN_UP_LINK and is_known:
        return write_letter(MailKind.HAS_ACCOUNT, mail.language, mail.email, f"{web_address}/login")

    address = write_link_address(web_address, link)

    return write_letter(mail.kind, mail.language, mail.email, address)


def write_mail(session: Session, mail: WaitingMail) -> Mail | None:
    if mail.link_id is not None:
        return write_mail_about_a_link(session, mail)

    web_address = find_site_choices(session).web_address

    return write_letter(mail.kind, mail.language, mail.email, f"{web_address}/forgot-password")


def prepare_mail(
    connect_mail_sender: Connect[MailSender], mail_id: int
) -> tuple[MailSender, Mail] | None:
    with Session(engine) as session:
        waiting = session.get(WaitingMail, mail_id)
        mail = None if waiting is None else write_mail(session, waiting)

        return None if mail is None else (connect_mail_sender(session), mail)


def send_mail(connect_mail_sender: Connect[MailSender], mail_id: int) -> None:
    prepared = prepare_mail(connect_mail_sender, mail_id)

    if prepared is not None:
        mail_sender, mail = prepared
        mail_sender.send(mail)

    with Session(engine) as session, session.begin():
        session.execute(sa.delete(WaitingMail).where(WaitingMail.id == mail_id))
