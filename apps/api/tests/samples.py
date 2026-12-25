from collections.abc import Callable, Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from time import monotonic, sleep
from uuid import uuid4

import sqlalchemy as sa
from fastapi import FastAPI, Request, Response
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.admin.models import MailServer
from app.admin.schemas import SiteChoices
from app.admin.service import FIRST_SITE_CHOICES, write_site_settings
from app.auth.passwords import hash_password
from app.auth.sessions import SESSION_COOKIE, start_session
from app.clients.mail import Mail, MailSecurity
from app.clients.storage import create_file_name
from app.core.database import Base, engine
from app.core.language import Language
from app.main import app
from app.songs.models import Song, SongState
from app.songs.schemas import Genre
from app.users.models import User
from app.users.schemas import Role
from app.users.service import NewUser, create_user

ADDRESS_OF_THE_APP = "https://testserver"
ADDRESS_OF_A_VISITOR = "203.0.113.7"
WORDS_TO_LOG_IN = "a long enough example"
PASSWORD_HASH = hash_password(SecretStr(WORDS_TO_LOG_IN))


class SampleMailSender:
    def __init__(self) -> None:
        self.mails: list[Mail] = []
        self.errors: list[Exception] = []

    def send(self, mail: Mail) -> None:
        if self.errors:
            raise self.errors.pop(0)

        self.mails.append(mail)


def visit(
    session_token: str | None = None, address: str = ADDRESS_OF_A_VISITOR, api: FastAPI = app
) -> TestClient:
    cookies = {} if session_token is None else {SESSION_COOKIE: session_token}

    return TestClient(api, base_url=ADDRESS_OF_THE_APP, client=(address, 50000), cookies=cookies)


def save[Row: Base](row: Row) -> Row:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        session.add(row)

    return row


def add_user(
    name: str = "Kule Kahve",
    role: Role = Role.USER,
    language: Language = Language.ENGLISH,
) -> User:
    new_user = NewUser(
        email=f"{uuid4().hex}@example.com",
        name=name,
        password_hash=PASSWORD_HASH,
        language=language,
        role=role,
    )

    with Session(engine, expire_on_commit=False) as session, session.begin():
        return create_user(session, new_user)


def change_user(user: User, **values: object) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(User).where(User.id == user.id).values(values))


def write_site_choices(**changes: object) -> None:
    choices = SiteChoices.model_validate(FIRST_SITE_CHOICES.model_dump() | changes)

    with Session(engine) as session, session.begin():
        write_site_settings(session, choices)


def add_mail_server() -> None:
    save(
        MailServer(server="mail", port=1025, security=MailSecurity.NONE, sender="music@example.com")
    )


def add_ready_song(user: User, **values: object) -> Song:
    now = datetime.now(UTC)

    ready_song = {
        "user_id": user.id,
        "request_id": uuid4(),
        "state": SongState.READY,
        "valence": 0.4,
        "texture": -0.6,
        "energy": -0.3,
        "wish": "",
        "length_ms": 120_000,
        "instrumental": True,
        "title_language": user.language,
        "title": "Quiet Rain",
        "description": "A soft guitar for a slow morning.",
        "genre": Genre.FOLK,
        "tempo": 72,
        "sound_tags": ["calm", "guitar"],
        "prompt": "Soft folk at 72 BPM.",
        "service_song_id": "service-song",
        "file_name": create_file_name(),
        "real_length_ms": 119_000,
        "started_at": now,
        "ended_at": now,
    }

    return save(Song(**(ready_song | values)))


def sign_in(user: User, api: FastAPI = app) -> TestClient:
    request = Request({"type": "http", "headers": []})
    response = Response()

    with Session(engine) as session:
        start_session(session, session.get_one(User, user.id), request, response)

    name_and_value = response.headers["set-cookie"].partition(";")[0]

    return visit(name_and_value.removeprefix(f"{SESSION_COOKIE}="), api=api)


@contextmanager
def count_queries() -> Iterator[list[str]]:
    queries: list[str] = []

    def add_query(*details: object) -> None:
        queries.append(str(details[2]))

    sa.event.listen(engine, "before_cursor_execute", add_query)

    try:
        yield queries
    finally:
        sa.event.remove(engine, "before_cursor_execute", add_query)


def count_waiting_connections() -> int:
    query = sa.text(
        "SELECT pid FROM pg_stat_activity"
        " WHERE datname = current_database() AND wait_event_type = 'Lock'"
    )

    with engine.connect() as connection:
        return len(connection.execute(query).all())


def wait_until(is_done: Callable[[], bool]) -> None:
    last_time = monotonic() + 30

    while not is_done():
        assert monotonic() < last_time

        sleep(0.05)
