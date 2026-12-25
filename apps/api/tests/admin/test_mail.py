import pytest
import sqlalchemy as sa
from pydantic import SecretStr, ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.admin.mail import (
    connect_mail_sender,
    find_mail_account,
    has_mail_account,
    save_mail_account,
)
from app.admin.models import MailServer
from app.admin.schemas import NewMailAccount
from app.admin.service import ServiceNotReady
from app.clients.mail import MailSecurity, SmtpMailSender
from app.core.database import engine
from app.core.errors import WrongInput
from app.users.models import User
from tests.samples import write_site_choices

WORDS = "abcd efgh ijkl mnop"
OTHER_WORDS = "qrst uvwx yzab cdef"

ACCOUNT = {
    "server": "smtp.example.com",
    "port": 587,
    "security": "starttls",
    "sender": "music@example.com",
    "username": "music",
}

WITHOUT_PASSWORD = {
    "server": "mail",
    "port": 1025,
    "security": "none",
    "username": None,
    "password": None,
}


@pytest.fixture(autouse=True)
def site_with_an_address(empty_database: None) -> None:
    del empty_database

    write_site_choices()


def write_account(admin: User, **changes: object) -> None:
    account = NewMailAccount.model_validate(ACCOUNT | {"password": WORDS} | changes)

    with Session(engine) as session:
        save_mail_account(session, admin, account)


def read_sender() -> SmtpMailSender:
    with Session(engine) as session:
        sender = connect_mail_sender(session)

    assert isinstance(sender, SmtpMailSender)

    return sender


def read_last_four() -> str | None:
    with Session(engine) as session:
        saved = find_mail_account(session)

    assert saved is not None

    return saved.last_four


def test_a_new_site_has_no_mail_account() -> None:
    with Session(engine) as session:
        assert find_mail_account(session) is None
        assert not has_mail_account(session)

        with pytest.raises(ServiceNotReady):
            connect_mail_sender(session)


def test_the_sender_gets_the_saved_account(admin: User) -> None:
    write_account(admin)

    with Session(engine) as session:
        assert has_mail_account(session)

    assert read_last_four() == "mnop"
    assert read_sender() == SmtpMailSender(
        server="smtp.example.com",
        port=587,
        security=MailSecurity.STARTTLS,
        sender="music@example.com",
        username="music",
        password=SecretStr(WORDS),
    )


def test_the_password_stays_when_only_the_sender_changes(admin: User) -> None:
    write_account(admin)
    write_account(admin, sender="other@example.com", password=None)

    sender = read_sender()

    assert (sender.sender, sender.password) == ("other@example.com", SecretStr(WORDS))


@pytest.mark.parametrize(
    "changes",
    [{"server": "smtp.other.example"}, {"port": 465}, {"security": "tls"}],
)
def test_the_old_password_never_goes_to_another_server(
    admin: User, changes: dict[str, object]
) -> None:
    write_account(admin)

    with pytest.raises(WrongInput):
        write_account(admin, password=None, **changes)

    assert read_sender().server == "smtp.example.com"

    write_account(admin, password=OTHER_WORDS, **changes)

    assert read_sender().password == SecretStr(OTHER_WORDS)


def test_a_username_needs_a_password(admin: User) -> None:
    with pytest.raises(WrongInput):
        write_account(admin, password=None)

    write_account(admin, **WITHOUT_PASSWORD)

    with pytest.raises(WrongInput):
        write_account(admin, **(WITHOUT_PASSWORD | {"username": "music"}))


def test_an_account_without_a_username_forgets_the_password(admin: User) -> None:
    write_account(admin)
    write_account(admin, **WITHOUT_PASSWORD)

    assert read_last_four() is None
    assert read_sender().password is None


@pytest.mark.parametrize(
    "changes",
    [
        {"server": ""},
        {"server": "smtp.example.com/path"},
        {"server": "two words"},
        {"port": 0},
        {"port": 65_536},
        {"security": "ssl"},
        {"security": "none"},
        {"server": "8.8.8.8", "security": "none"},
        {"sender": "music"},
        {"sender": "music@example.com\nBcc: a@example.com"},
        {"username": ""},
        {"username": None},
        {"password": ""},
        {"password": "schlüssel"},
        {"password": "a" * 201},
        {"other": "field"},
    ],
)
def test_a_wrong_account_is_refused(admin: User, changes: dict[str, object]) -> None:
    with pytest.raises(ValidationError) as caught:
        write_account(admin, **changes)

    assert WORDS not in str(caught.value)


def test_the_database_has_one_mail_account(admin: User) -> None:
    write_account(admin)

    with pytest.raises(IntegrityError, match="only_one_row"), engine.begin() as connection:
        connection.execute(sa.update(MailServer).values(is_only_row=False))
