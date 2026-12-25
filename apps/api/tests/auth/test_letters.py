import pytest

from app.auth.letters import write_letter
from app.auth.models import MailKind
from app.core.language import TEXTS, Language

ADDRESS = "https://music.example.com/sign-up#token"

KINDS_WITH_A_BUTTON = {
    MailKind.HAS_ACCOUNT,
    MailKind.INVITATION,
    MailKind.LOGIN_CHANGED,
    MailKind.RESET_LINK,
    MailKind.SIGN_UP_LINK,
}


@pytest.mark.parametrize("language", Language)
def test_each_mail_has_a_text_and_each_text_has_a_mail(language: Language) -> None:
    texts = TEXTS[language]["emails"]

    assert set(texts) == set(MailKind)
    assert {kind for kind, text in texts.items() if "button" in text} == KINDS_WITH_A_BUTTON


@pytest.mark.parametrize("language", Language)
@pytest.mark.parametrize("kind", MailKind)
def test_a_letter_says_the_same_as_text_and_as_a_page(kind: MailKind, language: Language) -> None:
    mail = write_letter(kind, language, "someone@example.com", ADDRESS)
    has_a_button = kind in KINDS_WITH_A_BUTTON

    assert mail.recipient == "someone@example.com"
    assert mail.subject
    assert "{" not in f"{mail.subject}{mail.text}{mail.html}"
    assert f'lang="{language.value}"' in mail.html
    assert (ADDRESS in mail.text) == has_a_button
    assert (f'href="{ADDRESS}"' in mail.html) == has_a_button
    assert mail.text.splitlines()[0] in mail.html


@pytest.mark.parametrize(
    ("kind", "length"),
    [
        (MailKind.INVITATION, "7 days"),
        (MailKind.RESET_LINK, "30 minutes"),
        (MailKind.SIGN_UP_LINK, "24 hours"),
    ],
)
def test_a_letter_says_how_long_its_link_works(kind: MailKind, length: str) -> None:
    assert length in write_letter(kind, Language.ENGLISH, "someone@example.com", ADDRESS).text


def test_an_address_cannot_add_something_to_the_page() -> None:
    hostile = 'https://example.com/"><script>'

    page = write_letter(MailKind.INVITATION, Language.ENGLISH, "a@example.com", hostile).html

    assert "<script>" not in page
    assert "&quot;&gt;&lt;script&gt;" in page
