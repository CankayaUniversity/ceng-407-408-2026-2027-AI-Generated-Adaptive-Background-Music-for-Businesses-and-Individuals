from datetime import timedelta
from http import HTTPStatus

import sqlalchemy as sa
from fastapi import Request
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.admin.service import ServiceNotReady, find_site_choices
from app.auth.access import check_not_blocked
from app.auth.links import LinkEnded, add_link, end_links, find_open_link, use_link
from app.auth.mails import has_account, mail_later
from app.auth.models import EmailLink, LinkKind, MailKind
from app.auth.passwords import check_not_common, hash_password, is_correct_password
from app.auth.schemas import ChangedPassword, Credentials, NewAccount, NewPassword
from app.auth.sessions import end_all_sessions, end_other_sessions
from app.core.errors import AppError
from app.core.language import Language
from app.core.limits import Limit, count_attempt
from app.users.models import User
from app.users.schemas import Role
from app.users.service import CURRENT_TERMS, NewUser, create_user, lock_person

LOGINS_OF_AN_ACCOUNT = Limit(name="login_account", attempts=10, period=timedelta(minutes=15))
LINKS_OF_AN_EMAIL = Limit(name="links_email", attempts=3, period=timedelta(hours=1))


class WrongLogin(AppError):
    status = HTTPStatus.UNAUTHORIZED
    code = "wrong_login"


class WrongPassword(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "wrong_password"


class SignUpClosed(AppError):
    status = HTTPStatus.FORBIDDEN
    code = "sign_up_closed"


def has_new_password(session: Session, user: User) -> bool:
    checked_hash = user.password_hash

    return lock_person(session, user.id).password_hash != checked_hash


def check_login(session: Session, credentials: Credentials) -> User:
    count_attempt(LOGINS_OF_AN_ACCOUNT, credentials.email)

    user = session.scalar(sa.select(User).where(User.email == credentials.email))
    password_hash = None if user is None else user.password_hash

    if not is_correct_password(password_hash, credentials.password) or user is None:
        raise WrongLogin

    if has_new_password(session, user):
        raise WrongLogin

    check_not_blocked(user)

    return user


def check_own_password(session: Session, user: User, password: SecretStr) -> None:
    count_attempt(LOGINS_OF_AN_ACCOUNT, user.email)

    if not is_correct_password(user.password_hash, password) or has_new_password(session, user):
        raise WrongPassword

    check_not_blocked(user)


def is_sign_up_open(session: Session) -> bool:
    return find_site_choices(session).sign_up_is_open


def send_link(
    session: Session, kind: LinkKind, mail_kind: MailKind, email: str, language: Language
) -> None:
    count_attempt(LINKS_OF_AN_EMAIL, email)

    link = add_link(session, kind, email)

    if not mail_later(session, mail_kind, email, language, link):
        raise ServiceNotReady

    session.commit()


def send_link_to_sign_up(session: Session, email: str, language: Language) -> None:
    if not is_sign_up_open(session):
        raise SignUpClosed

    send_link(session, LinkKind.SIGN_UP, MailKind.SIGN_UP_LINK, email, language)


def send_link_to_reset(session: Session, email: str, language: Language) -> None:
    send_link(session, LinkKind.RESET, MailKind.RESET_LINK, email, language)


def check_sign_up_link(session: Session, link: EmailLink) -> None:
    is_invitation = link.role is not None

    if not is_invitation and not is_sign_up_open(session):
        raise SignUpClosed

    if has_account(session, link.email):
        raise LinkEnded


def find_email_of_link(session: Session, token: str) -> str:
    link = find_open_link(session, LinkKind.SIGN_UP, token)

    check_sign_up_link(session, link)

    return link.email


def create_account(session: Session, new_account: NewAccount, language: Language) -> User:
    check_not_common(new_account.password)

    link = use_link(session, LinkKind.SIGN_UP, new_account.token)

    check_sign_up_link(session, link)

    return create_user(
        session,
        NewUser(
            email=link.email,
            name=new_account.name,
            password_hash=hash_password(new_account.password),
            language=language,
            role=link.role or Role.USER,
            accepted_terms=CURRENT_TERMS if new_account.accepted_terms is not None else None,
        ),
    )


def save_password(session: Session, user: User, password: SecretStr) -> None:
    check_not_common(password)

    user.password_hash = hash_password(password)

    end_links(session, LinkKind.RESET, user.email)
    mail_later(session, MailKind.LOGIN_CHANGED, user.email, user.language)


def save_forgotten_password(session: Session, new_password: NewPassword) -> None:
    email = find_open_link(session, LinkKind.RESET, new_password.token).email

    user = session.scalar(sa.select(User).where(User.email == email))

    if user is None:
        raise LinkEnded

    lock_person(session, user.id)
    use_link(session, LinkKind.RESET, new_password.token)

    save_password(session, user, new_password.password)
    end_all_sessions(session, user)

    session.commit()


def save_changed_password(
    session: Session, user: User, passwords: ChangedPassword, request: Request
) -> None:
    check_own_password(session, user, passwords.current_password)

    save_password(session, user, passwords.new_password)
    end_other_sessions(session, user, request)

    session.commit()


def sign_out_others(session: Session, user: User, request: Request) -> None:
    end_other_sessions(session, user, request)

    session.commit()
