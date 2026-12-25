from http import HTTPStatus

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction, MailServer, SavedKey, SettingsGroup
from app.admin.schemas import NewMailAccount, SavedMailAccount
from app.admin.service import ServiceNotReady, has_web_address, read_key, write_key
from app.auth.letters import write_letter
from app.auth.models import MailKind
from app.clients.mail import MailRefused, MailSender, MailUnavailable, SmtpMailSender
from app.core.errors import AppError, WrongInput
from app.users.models import User

KEY_NAME = "mail"


class MailNotSent(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "mail_not_sent"


class NoSiteAddress(AppError):
    status = HTTPStatus.CONFLICT
    code = "no_site_address"


def find_mail_account(session: Session) -> SavedMailAccount | None:
    row = session.execute(
        sa.select(MailServer, SavedKey.last_four)
        .outerjoin(SavedKey, SavedKey.name == KEY_NAME)
        .execution_options(populate_existing=True)
    ).one_or_none()

    if row is None:
        return None

    server, last_four = row

    return SavedMailAccount.model_validate(
        {"account": server, "last_four": last_four, "changed_at": server.changed_at},
        from_attributes=True,
    )


def has_mail_account(session: Session) -> bool:
    return session.scalar(sa.select(sa.select(MailServer.server).exists())) is True


def needs_the_password_again(session: Session, account: NewMailAccount) -> bool:
    if account.username is None or account.password is not None:
        return False

    old = session.scalar(
        sa.select(MailServer).with_for_update().execution_options(populate_existing=True)
    )

    if old is None or old.username is None:
        return True

    return (old.server, old.port, old.security) != (account.server, account.port, account.security)


def save_mail_account(session: Session, admin: User, account: NewMailAccount) -> None:
    if not has_web_address(session):
        raise NoSiteAddress

    if needs_the_password_again(session, account):
        raise WrongInput

    values = account.model_dump(exclude={"password"})
    new = postgresql.insert(MailServer).values(values)

    session.execute(
        new.on_conflict_do_update(
            index_elements=[MailServer.is_only_row],
            set_={name: new.excluded[name] for name in (*values, "changed_at")},
        )
    )

    if account.password is not None:
        write_key(session, KEY_NAME, account.password)
    elif account.username is None:
        session.execute(sa.delete(SavedKey).where(SavedKey.name == KEY_NAME))

    record_action(session, admin, AuditAction.CHANGE_MAIL_ACCOUNT, SettingsGroup.MAIL_ACCOUNT)

    session.commit()


def connect_mail_sender(session: Session) -> MailSender:
    saved = find_mail_account(session)

    if saved is None:
        raise ServiceNotReady

    return SmtpMailSender(**saved.account.model_dump(), password=read_key(session, KEY_NAME))


def send_test_mail(session: Session, admin: User) -> None:
    sender = connect_mail_sender(session)
    mail = write_letter(MailKind.TEST, admin.language, admin.email)

    record_action(session, admin, AuditAction.SEND_TEST_MAIL, SettingsGroup.MAIL_ACCOUNT)

    session.commit()

    try:
        sender.send(mail)
    except MailRefused, MailUnavailable:
        raise MailNotSent from None
