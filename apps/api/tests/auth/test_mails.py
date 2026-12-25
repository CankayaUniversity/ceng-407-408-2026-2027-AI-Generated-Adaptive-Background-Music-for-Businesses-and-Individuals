from collections.abc import Callable
from datetime import UTC, datetime

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.links import add_link, make_link_token
from app.auth.mails import mail_later
from app.auth.models import EmailLink, LinkKind, MailKind, WaitingMail
from app.auth.tasks import send_waiting_mail
from app.clients.mail import Mail, MailRefused, MailUnavailable
from app.core.database import engine
from app.core.language import Language
from app.users.models import User
from app.users.schemas import Role
from tests.samples import SampleMailSender

EMAIL = "someone@example.com"
WEB_ADDRESS = "http://localhost:3000"

LINKS = {
    MailKind.INVITATION: (LinkKind.SIGN_UP, Role.USER),
    MailKind.SIGN_UP_LINK: (LinkKind.SIGN_UP, None),
    MailKind.RESET_LINK: (LinkKind.RESET, None),
}

type FindTaskStates = Callable[[str], list[str]]
type RunTasks = Callable[[], None]


def add_mail(kind: MailKind, email: str = EMAIL) -> EmailLink | None:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        link = None

        if kind in LINKS:
            link_kind, role = LINKS[kind]
            link = add_link(session, link_kind, email, role)

        assert mail_later(session, kind, email, Language.ENGLISH, link)

    return link


def count_waiting_mails() -> int:
    with Session(engine) as session:
        return session.scalars(sa.select(sa.func.count()).select_from(WaitingMail)).one()


def end_the_wait() -> None:
    query = sa.text("UPDATE procrastinate_jobs SET scheduled_at = now() WHERE status = 'todo'")

    with engine.begin() as connection:
        connection.execute(query)


@pytest.mark.parametrize("kind", [MailKind.INVITATION, MailKind.SIGN_UP_LINK])
def test_a_new_person_gets_the_link(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, kind: MailKind
) -> None:
    link = add_mail(kind)

    run_waiting_tasks()

    assert link is not None
    [mail] = mail_sender.mails
    assert mail.recipient == EMAIL
    assert f"{WEB_ADDRESS}/sign-up#{make_link_token(link)}\n" in mail.text
    assert count_waiting_mails() == 0


def test_a_person_with_an_account_gets_the_link_for_a_new_password(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, user: User
) -> None:
    link = add_mail(MailKind.RESET_LINK, user.email)

    run_waiting_tasks()

    assert link is not None
    assert f"{WEB_ADDRESS}/reset-password#{make_link_token(link)}" in mail_sender.mails[0].text


def test_a_person_with_an_account_hears_about_it_and_gets_no_link(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, user: User
) -> None:
    add_mail(MailKind.SIGN_UP_LINK, user.email)

    run_waiting_tasks()

    [mail] = mail_sender.mails
    assert mail.subject == "You have an account already"
    assert f"{WEB_ADDRESS}/login" in mail.text
    assert "#" not in mail.text


def test_an_unknown_email_gets_no_link_for_a_new_password(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    add_mail(MailKind.RESET_LINK)

    run_waiting_tasks()

    assert mail_sender.mails == []
    assert count_waiting_mails() == 0


def test_a_link_that_ended_is_not_sent(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    add_mail(MailKind.INVITATION)

    with engine.begin() as connection:
        connection.execute(sa.update(EmailLink).values(used_at=datetime.now(UTC)))

    run_waiting_tasks()

    assert mail_sender.mails == []


@pytest.mark.parametrize("kind", [MailKind.LOGIN_CHANGED, MailKind.ACCOUNT_DELETED])
def test_news_about_an_account_needs_no_link(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, kind: MailKind
) -> None:
    add_mail(kind)

    run_waiting_tasks()

    assert [mail.recipient for mail in mail_sender.mails] == [EMAIL]


def test_a_deleted_link_takes_its_mail_away(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, find_task_states: FindTaskStates
) -> None:
    add_mail(MailKind.INVITATION)

    with engine.begin() as connection:
        connection.execute(sa.delete(EmailLink))

    run_waiting_tasks()

    assert mail_sender.mails == []
    assert find_task_states(send_waiting_mail.name) == ["succeeded"]


def test_a_slow_mail_server_does_not_hold_the_link(
    mail_sender: SampleMailSender,
    run_waiting_tasks: RunTasks,
    find_task_states: FindTaskStates,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def delete_the_link(_: Mail) -> None:
        with engine.begin() as connection:
            connection.execute(sa.text("SET LOCAL lock_timeout = '1s'"))
            connection.execute(sa.delete(EmailLink))

    monkeypatch.setattr(mail_sender, "send", delete_the_link)
    add_mail(MailKind.INVITATION)

    run_waiting_tasks()

    assert find_task_states(send_waiting_mail.name) == ["succeeded"]
    assert count_waiting_mails() == 0


def test_a_server_that_is_away_gets_three_tries(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, find_task_states: FindTaskStates
) -> None:
    mail_sender.errors = [MailUnavailable() for _ in range(4)]
    add_mail(MailKind.ACCOUNT_DELETED)

    for _ in range(4):
        run_waiting_tasks()
        end_the_wait()

    assert len(mail_sender.errors) == 1
    assert find_task_states(send_waiting_mail.name) == ["failed"]


def test_a_mail_arrives_at_the_second_try(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks
) -> None:
    mail_sender.errors = [MailUnavailable()]
    add_mail(MailKind.ACCOUNT_DELETED)

    run_waiting_tasks()
    assert (len(mail_sender.mails), count_waiting_mails()) == (0, 1)

    end_the_wait()
    run_waiting_tasks()
    assert (len(mail_sender.mails), count_waiting_mails()) == (1, 0)


def test_a_refused_mail_is_not_tried_again(
    mail_sender: SampleMailSender, run_waiting_tasks: RunTasks, find_task_states: FindTaskStates
) -> None:
    mail_sender.errors = [MailRefused()]
    add_mail(MailKind.ACCOUNT_DELETED)

    run_waiting_tasks()

    assert find_task_states(send_waiting_mail.name) == ["failed"]


@pytest.mark.usefixtures("empty_queue")
def test_without_a_mail_account_nothing_waits(find_task_states: FindTaskStates) -> None:
    with Session(engine) as session, session.begin():
        assert not mail_later(session, MailKind.ACCOUNT_DELETED, EMAIL, Language.TURKISH)

    assert count_waiting_mails() == 0
    assert find_task_states(send_waiting_mail.name) == []
