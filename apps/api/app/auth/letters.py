from dataclasses import dataclass
from datetime import timedelta
from html import escape

from app.auth.links import INVITATION_LENGTH, RESET_LINK_LENGTH, SIGN_UP_LINK_LENGTH
from app.auth.models import MailKind
from app.clients.mail import Mail
from app.core.language import TEXTS, Language

APP_NAME = "Zonedio"

VALUES = {
    "app": APP_NAME,
    "invitation_days": INVITATION_LENGTH // timedelta(days=1),
    "reset_minutes": RESET_LINK_LENGTH // timedelta(minutes=1),
    "sign_up_hours": SIGN_UP_LINK_LENGTH // timedelta(hours=1),
}

PAGE_STYLE = "font-family: sans-serif; font-size: 16px; line-height: 1.5; color: #1a1a1a"
BUTTON_STYLE = (
    "display: inline-block; padding: 12px 24px; border-radius: 24px;"
    " background: #1a1a1a; color: #ffffff; text-decoration: none"
)


@dataclass(frozen=True)
class Button:
    label: str
    address: str


def write_text(paragraphs: list[str], button: Button | None) -> str:
    lines = [*paragraphs, f"{button.label}:\n{button.address}"] if button else paragraphs

    return "\n\n".join(lines) + "\n"


def write_page(
    language: Language, subject: str, paragraphs: list[str], button: Button | None
) -> str:
    parts = [f"<h1>{escape(subject)}</h1>"]
    parts += [f"<p>{escape(paragraph)}</p>" for paragraph in paragraphs]

    if button:
        address = escape(button.address)

        parts += [
            f'<p><a href="{address}" style="{BUTTON_STYLE}">{escape(button.label)}</a></p>',
            f"<p>{address}</p>",
        ]

    return (
        f'<!doctype html><html lang="{language.value}"><head><meta charset="utf-8">'
        f'<title>{escape(subject)}</title></head><body style="{PAGE_STYLE}">'
        f"{''.join(parts)}</body></html>"
    )


def write_letter(
    kind: MailKind, language: Language, recipient: str, address: str | None = None
) -> Mail:
    text = TEXTS[language]["emails"][kind]
    label = text.get("button")

    subject = text["subject"].format_map(VALUES)
    paragraphs = [paragraph.format_map(VALUES) for paragraph in text["paragraphs"]]
    button = Button(label, address) if label and address else None

    return Mail(
        sender_name=APP_NAME,
        recipient=recipient,
        subject=subject,
        text=write_text(paragraphs, button),
        html=write_page(language, subject, paragraphs, button),
    )
