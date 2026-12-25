import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import format_datetime, formataddr, localtime, make_msgid
from enum import StrEnum
from typing import Protocol

from pydantic import SecretStr

TIMEOUT_SECONDS = 15
FIRST_LASTING_REFUSAL = 500


class MailSecurity(StrEnum):
    NONE = "none"
    STARTTLS = "starttls"
    TLS = "tls"


@dataclass(frozen=True)
class Mail:
    sender_name: str
    recipient: str
    subject: str
    text: str
    html: str


class MailSender(Protocol):
    def send(self, mail: Mail) -> None: ...


class MailUnavailable(Exception):
    pass


class MailRefused(Exception):
    pass


def write_message(mail: Mail, sender: str) -> EmailMessage:
    message = EmailMessage()

    message["From"] = formataddr((mail.sender_name, sender))
    message["To"] = mail.recipient
    message["Subject"] = mail.subject
    message["Date"] = format_datetime(localtime())
    message["Message-ID"] = make_msgid(domain=sender.rpartition("@")[2])
    message["Auto-Submitted"] = "auto-generated"

    message.set_content(mail.text)
    message.add_alternative(mail.html, subtype="html")

    return message


def read_refusal(status: int) -> MailUnavailable | MailRefused:
    return MailRefused() if status >= FIRST_LASTING_REFUSAL else MailUnavailable()


@dataclass(frozen=True)
class SmtpMailSender:
    server: str
    port: int
    security: MailSecurity
    sender: str
    username: str | None = None
    password: SecretStr | None = None

    def connect(self) -> smtplib.SMTP:
        if self.security is MailSecurity.TLS:
            return smtplib.SMTP_SSL(
                self.server,
                self.port,
                timeout=TIMEOUT_SECONDS,
                context=ssl.create_default_context(),
            )

        return smtplib.SMTP(self.server, self.port, timeout=TIMEOUT_SECONDS)

    def deliver(self, message: EmailMessage) -> None:
        with self.connect() as connection:
            if self.security is MailSecurity.STARTTLS:
                connection.starttls(context=ssl.create_default_context())

            if self.username is not None and self.password is not None:
                connection.login(self.username, self.password.get_secret_value())

            connection.send_message(message)

    def send(self, mail: Mail) -> None:
        try:
            self.deliver(write_message(mail, self.sender))
        except smtplib.SMTPRecipientsRefused as error:
            raise read_refusal(error.recipients[mail.recipient][0]) from None
        except smtplib.SMTPResponseException as error:
            raise read_refusal(error.smtp_code) from None
        except smtplib.SMTPNotSupportedError, ssl.SSLCertVerificationError:
            raise MailRefused from None
        except OSError:
            raise MailUnavailable from None
