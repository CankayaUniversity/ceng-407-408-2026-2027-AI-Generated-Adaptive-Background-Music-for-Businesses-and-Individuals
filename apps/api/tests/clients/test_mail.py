import socketserver
import ssl
from collections.abc import Callable, Iterator
from email import message_from_bytes, policy
from email.message import EmailMessage
from threading import Thread
from typing import override

import pytest
from pydantic import SecretStr

from app.clients.mail import (
    Mail,
    MailRefused,
    MailSecurity,
    MailUnavailable,
    SmtpMailSender,
)

MAIL = Mail(
    sender_name="Küçük Kahve",
    recipient="someone@example.com",
    subject="Öğle müziği",
    text="Müzik için\nhttps://music.example.com/sign-up#abc",
    html="<p>Müzik için</p>",
)

USUAL_ANSWERS = {"DATA": "354 go on", "EHLO": "250-hello\r\n250 AUTH PLAIN", "QUIT": "221 bye"}
SECONDS_BETWEEN_LOOKS = 0.01

type StartServer = Callable[..., SampleServer]


class SampleServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(self, answers: dict[str, str]) -> None:
        super().__init__(("127.0.0.1", 0), Conversation)

        self.answers = answers
        self.commands: list[str] = []
        self.mails: list[bytes] = []


class Conversation(socketserver.StreamRequestHandler):
    def answer(self, line: str) -> None:
        self.wfile.write(f"{line}\r\n".encode())

    def read_mail(self) -> bytes:
        return b"".join(iter(self.rfile.readline, b".\r\n"))

    @override
    def handle(self) -> None:
        assert isinstance(self.server, SampleServer)

        self.answer("220 ready")

        for raw_line in self.rfile:
            line = raw_line.decode("ascii", "replace").strip()
            command = line.partition(" ")[0].upper()
            self.server.commands.append(line)

            answer = (USUAL_ANSWERS | self.server.answers).get(command, "250 ok")
            self.answer(answer)

            if answer == USUAL_ANSWERS["DATA"]:
                self.server.mails.append(self.read_mail())
                self.answer("250 saved")


@pytest.fixture
def start_server() -> Iterator[StartServer]:
    running: list[SampleServer] = []

    def start(**answers: str) -> SampleServer:
        server = SampleServer(answers)
        Thread(target=server.serve_forever, args=(SECONDS_BETWEEN_LOOKS,), daemon=True).start()
        running.append(server)

        return server

    yield start

    for server in running:
        server.shutdown()
        server.server_close()


def make_sender(
    server: SampleServer,
    security: MailSecurity = MailSecurity.NONE,
    username: str | None = None,
) -> SmtpMailSender:
    return SmtpMailSender(
        server="127.0.0.1",
        port=server.server_address[1],
        security=security,
        sender="music@example.com",
        username=username,
        password=SecretStr("a long enough example") if username else None,
    )


def read_mail(server: SampleServer) -> EmailMessage:
    [content] = server.mails

    return message_from_bytes(content, policy=policy.default)


def read_part(mail: EmailMessage, kind: str) -> str:
    part = mail.get_body((kind,))

    assert part is not None

    return "\n".join(str(part.get_content()).splitlines())


def test_a_mail_arrives_as_plain_text_and_as_a_page(start_server: StartServer) -> None:
    server = start_server()

    make_sender(server).send(MAIL)

    mail = read_mail(server)

    assert mail["From"] == "Küçük Kahve <music@example.com>"
    assert mail["To"] == MAIL.recipient
    assert mail["Subject"] == MAIL.subject
    assert mail["Message-ID"].endswith("@example.com>")
    assert mail["Auto-Submitted"] == "auto-generated"
    assert read_part(mail, "plain") == MAIL.text
    assert read_part(mail, "html") == MAIL.html


def test_a_sender_without_a_username_does_not_log_in(start_server: StartServer) -> None:
    server = start_server()

    make_sender(server).send(MAIL)

    assert not [command for command in server.commands if command.startswith("AUTH")]


def test_a_sender_with_a_username_logs_in(start_server: StartServer) -> None:
    server = start_server(AUTH="235 welcome")

    make_sender(server, username="music").send(MAIL)

    assert [command for command in server.commands if command.startswith("AUTH")]
    assert len(server.mails) == 1


@pytest.mark.parametrize(
    ("command", "answer", "error"),
    [
        ("AUTH", "535 wrong password", MailRefused),
        ("AUTH", "454 later", MailUnavailable),
        ("MAIL", "550 wrong sender", MailRefused),
        ("MAIL", "451 later", MailUnavailable),
        ("RCPT", "550 nobody", MailRefused),
        ("RCPT", "450 later", MailUnavailable),
        ("DATA", "554 no", MailRefused),
        ("DATA", "421 later", MailUnavailable),
    ],
)
def test_a_refusal_says_if_a_second_try_can_help(
    start_server: StartServer, command: str, answer: str, error: type[Exception]
) -> None:
    server = start_server(**({"AUTH": "235 welcome"} | {command: answer}))

    with pytest.raises(error):
        make_sender(server, username="music").send(MAIL)

    assert server.mails == []


def test_a_server_that_does_not_answer_is_unavailable() -> None:
    with SampleServer({}) as server:
        sender = make_sender(server)

    with pytest.raises(MailUnavailable):
        sender.send(MAIL)


def test_a_mail_never_goes_out_without_the_chosen_encryption(start_server: StartServer) -> None:
    server = start_server()

    with pytest.raises(MailRefused):
        make_sender(server, MailSecurity.STARTTLS).send(MAIL)

    with pytest.raises(MailUnavailable):
        make_sender(server, MailSecurity.TLS).send(MAIL)

    assert server.mails == []


def test_a_server_with_an_unknown_certificate_is_refused(
    start_server: StartServer, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(*_: object, **__: object) -> None:
        raise ssl.SSLCertVerificationError

    monkeypatch.setattr("smtplib.SMTP_SSL", fail)

    with pytest.raises(MailRefused):
        make_sender(start_server(), MailSecurity.TLS).send(MAIL)


def test_a_new_line_in_a_name_cannot_add_a_header() -> None:
    sender = SmtpMailSender(
        server="127.0.0.1", port=1, security=MailSecurity.NONE, sender="music@example.com"
    )
    hostile = Mail(
        sender_name="Kahve",
        recipient="someone@example.com",
        subject="Hello\nBcc: other@example.com",
        text="",
        html="",
    )

    with pytest.raises(ValueError, match="linefeed"):
        sender.send(hostile)
