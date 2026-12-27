import asyncio
import base64
import logging
import os
import sys
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session
from starlette.requests import ClientDisconnect
from starlette.types import Message, Scope

from app.auth.sessions import SESSION_COOKIE
from app.clients.language_model.service import LanguageModelRefused, LanguageModelUnavailable
from app.clients.storage import store
from app.core.database import Base, engine
from app.core.logs import JsonFormatter
from app.main import app
from app.moods.models import RoomMood
from app.moods.photo import write_jpeg
from app.moods.service import PhotoNotAllowed, prepare_photo_reader
from app.users.models import User
from tests.moods.samples import (
    MOOD,
    OWNER_OF_THE_CAMERA,
    SampleModel,
    answer_with,
    count_open_connections,
    find_activities,
    make_photo,
    use_model,
)
from tests.samples import ADDRESS_OF_A_VISITOR, ADDRESS_OF_THE_APP, change_user, sign_in

ANALYSIS = "/api/moods/analysis"
WRITING_FLAGS = os.O_WRONLY | os.O_RDWR | os.O_CREAT
CHANGED_BY_EACH_REQUEST = {"attempts", "moods", "sessions", "work"}


class FileWatch:
    def __init__(self) -> None:
        self.is_on = False
        self.written: list[str] = []

    def __call__(self, event: str, arguments: tuple[object, ...]) -> None:
        if not self.is_on or event != "open":
            return

        path, _, flags = arguments

        if isinstance(flags, int) and flags & WRITING_FLAGS:
            self.written.append(str(path))


file_watch = FileWatch()
sys.addaudithook(file_watch)


@pytest.fixture
def written_files() -> Iterator[list[str]]:
    file_watch.written = []
    file_watch.is_on = True

    yield file_watch.written

    file_watch.is_on = False


class SlowVisitor:
    def __init__(self, user: User, *messages: Message) -> None:
        self.token = sign_in(user).cookies[SESSION_COOKIE]
        self.messages = list(messages)
        self.open_connections: list[int] = []
        self.answers: list[Message] = []

    async def receive(self) -> Message:
        self.open_connections.append(count_open_connections())

        return self.messages.pop(0)

    async def send(self, message: Message) -> None:
        self.answers.append(message)

    def post_photo(self) -> int:
        scope: Scope = {
            "type": "http",
            "http_version": "1.1",
            "method": "POST",
            "scheme": "https",
            "path": ANALYSIS,
            "root_path": "",
            "query_string": b"",
            "headers": [
                (b"host", b"testserver"),
                (b"cookie", f"{SESSION_COOKIE}={self.token}".encode()),
            ],
            "client": (ADDRESS_OF_A_VISITOR, 50000),
            "server": ("testserver", 443),
        }

        asyncio.run(app(scope, self.receive, self.send))

        status: int = self.answers[0]["status"]

        return status


def make_part(content: bytes, *, is_last: bool) -> Message:
    return {"type": "http.request", "body": content, "more_body": not is_last}


def read_other_tables() -> dict[str, list[str]]:
    tables = [
        table for table in Base.metadata.sorted_tables if table.name not in CHANGED_BY_EACH_REQUEST
    ]

    with engine.connect() as connection:
        jobs = connection.execute(sa.text("SELECT * FROM procrastinate_jobs"))
        rows = {"procrastinate_jobs": [str(row) for row in jobs]}

        return rows | {
            table.name: [str(row) for row in connection.execute(sa.select(table))]
            for table in tables
        }


def write_as_text(photo: bytes) -> list[str]:
    return [repr(photo)[2:-1].replace("\\", ""), base64.b64encode(photo).decode()]


def find_traces(log: pytest.LogCaptureFixture) -> list[str]:
    photo = make_photo()
    starts = [photo[:30], write_jpeg(photo)[:30]]
    traces = [OWNER_OF_THE_CAMERA, *(trace for start in starts for trace in write_as_text(start))]

    formatter = JsonFormatter()
    lines = [
        f"{record.__dict__} {formatter.format(record)}".replace("\\", "") for record in log.records
    ]

    return [trace for trace in traces if any(trace in line for line in lines)]


@pytest.mark.parametrize("clean", [bytes, write_jpeg], ids=["as it came", "as it is sent"])
@pytest.mark.parametrize(
    "write",
    [repr, lambda photo: base64.b64encode(photo).decode()],
    ids=["bytes", "base64"],
)
def test_the_search_finds_a_photo_in_the_logs(
    caplog: pytest.LogCaptureFixture,
    clean: Callable[[bytes], bytes],
    write: Callable[[bytes], str],
) -> None:
    logger = logging.getLogger("app.moods.questions")

    logger.warning("asked", extra={"details": {"photo": "none"}})

    assert find_traces(caplog) == []

    logger.warning("asked", extra={"details": {"photo": write(clean(make_photo()))}})

    assert find_traces(caplog) != []


@pytest.fixture
def check_that_no_copy_stays(
    photographer: User,
    written_files: list[str],
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
) -> Callable[[], None]:
    del photographer

    stored_files: list[object] = []
    monkeypatch.setattr(store, "put_object", lambda **request: stored_files.append(request))

    rows_before = read_other_tables()

    def check() -> None:
        assert written_files == []
        assert stored_files == []
        assert find_traces(caplog) == []
        assert read_other_tables() == rows_before

    return check


@pytest.mark.parametrize(
    ("answers", "status"),
    [
        ([answer_with()], 200),
        (["no mood", "no mood"], 502),
        ([LanguageModelUnavailable()], 503),
        ([LanguageModelRefused()], 500),
        ([RuntimeError()], 500),
    ],
    ids=["success", "wrong answers", "no answer", "refused request", "broken code"],
)
def test_no_copy_of_a_photo_stays(
    photographer: User,
    check_that_no_copy_stays: Callable[[], None],
    answers: list[str | Exception],
    status: int,
) -> None:
    model = use_model(*answers)
    client = TestClient(
        app,
        base_url=ADDRESS_OF_THE_APP,
        client=(ADDRESS_OF_A_VISITOR, 50000),
        cookies=sign_in(photographer).cookies,
        raise_server_exceptions=False,
    )

    response = client.post(ANALYSIS, content=make_photo())

    assert response.status_code == status
    assert model.requests
    check_that_no_copy_stays()
    assert len(find_activities(photographer)) == (1 if status == 200 else 0)


def test_a_saved_mood_holds_only_the_words_of_the_model(photographer: User) -> None:
    use_model(answer_with())

    saved_id = sign_in(photographer).post(ANALYSIS, content=make_photo()).json()["saved_id"]

    with engine.connect() as connection:
        row = connection.execute(sa.select(RoomMood.__table__)).mappings().one()

    assert dict(row) == MOOD | {
        "id": row["id"],
        "public_id": row["public_id"],
        "user_id": photographer.id,
        "source": "photo",
        "created_at": row["created_at"],
    }
    assert str(row["public_id"]) == saved_id


def test_a_stop_in_the_middle_leaves_no_copy(
    photographer: User, check_that_no_copy_stays: Callable[[], None]
) -> None:
    model = use_model()
    visitor = SlowVisitor(
        photographer, make_part(make_photo()[:200], is_last=False), {"type": "http.disconnect"}
    )

    with pytest.raises(ClientDisconnect):
        visitor.post_photo()

    assert model.requests == []
    check_that_no_copy_stays()
    assert find_activities(photographer) == []


def test_no_connection_waits_for_a_slow_photo(photographer: User) -> None:
    use_model(answer_with())
    photo = make_photo()
    visitor = SlowVisitor(
        photographer, make_part(photo[:200], is_last=False), make_part(photo[200:], is_last=True)
    )

    assert visitor.post_photo() == 200
    assert visitor.open_connections == [0, 0]


def test_a_photo_without_consent_is_not_even_read(user: User) -> None:
    model = use_model()
    visitor = SlowVisitor(user)

    assert visitor.post_photo() == 403
    assert visitor.open_connections == []
    assert model.requests == []


def test_a_person_can_take_the_consent_back(photographer: User) -> None:
    model = use_model(answer_with())
    client = sign_in(photographer)

    first = client.post(ANALYSIS, content=make_photo())
    change_user(photographer, allows_photos=False)
    second = client.post(ANALYSIS, content=make_photo())

    assert first.status_code == 200
    assert second.status_code == 403
    assert second.json()["code"] == "photo_not_allowed"
    assert second.json()["message"]
    assert len(model.requests) == 1


def test_a_consent_that_ends_during_the_request_counts(photographer: User) -> None:
    with Session(engine) as session:
        person = session.get_one(User, photographer.id)

        change_user(photographer, allows_photos=False)

        with pytest.raises(PhotoNotAllowed):
            prepare_photo_reader(session, person, lambda _: SampleModel())


def test_no_consent_ends_while_the_service_is_chosen(photographer: User) -> None:
    def choose(_: Session) -> SampleModel:
        with Session(engine) as other, pytest.raises(OperationalError):
            other.get_one(User, photographer.id, with_for_update={"nowait": True})

        return SampleModel()

    with Session(engine) as session:
        prepare_photo_reader(session, session.get_one(User, photographer.id), choose)


def test_a_missing_consent_comes_before_a_missing_service(user: User) -> None:
    assert sign_in(user).post(ANALYSIS, content=make_photo()).status_code == 403


def test_the_watch_sees_a_written_file(written_files: list[str], tmp_path: Path) -> None:
    (tmp_path / "photo.jpg").write_bytes(make_photo())

    assert str(tmp_path / "photo.jpg") in written_files
