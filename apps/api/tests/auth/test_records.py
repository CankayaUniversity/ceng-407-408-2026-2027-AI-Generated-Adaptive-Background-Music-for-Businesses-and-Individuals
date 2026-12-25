from datetime import UTC, datetime

import pytest
from sqlalchemy.exc import IntegrityError

from app.auth.models import EmailLink, LinkKind, MailKind, WaitingMail
from app.auth.tokens import make_token
from app.core.language import Language
from app.users.schemas import Role
from tests.samples import save

pytestmark = pytest.mark.usefixtures("empty_database")


def add_link(kind: LinkKind, role: Role | None, email: str = "someone@example.com") -> EmailLink:
    return save(
        EmailLink(
            kind=kind,
            role=role,
            email=email,
            ends_at=datetime.now(UTC),
        )
    )


def test_only_an_invitation_has_a_role() -> None:
    assert add_link(LinkKind.SIGN_UP, None).used_at is None
    assert add_link(LinkKind.SIGN_UP, Role.MODERATOR).role is Role.MODERATOR
    assert add_link(LinkKind.RESET, None).role is None

    with pytest.raises(IntegrityError):
        add_link(LinkKind.RESET, Role.ADMIN)


def test_an_email_has_no_capital_letters() -> None:
    with pytest.raises(IntegrityError):
        add_link(LinkKind.SIGN_UP, None, "Someone@example.com")


def test_two_tokens_are_never_the_same() -> None:
    assert len({make_token() for _ in range(100)}) == 100
    assert all(20 <= len(make_token()) <= 100 for _ in range(100))


@pytest.mark.parametrize("kind", MailKind)
def test_only_a_mail_about_a_link_waits_with_a_link(kind: MailKind) -> None:
    link = add_link(LinkKind.SIGN_UP, None)
    needs_a_link = kind in {MailKind.INVITATION, MailKind.SIGN_UP_LINK, MailKind.RESET_LINK}
    link_id = None if needs_a_link else link.id

    with pytest.raises(IntegrityError):
        save(WaitingMail(kind=kind, link_id=link_id, email=link.email, language=Language.TURKISH))
