import json
import logging
import socket
import subprocess
import sys
import threading
import warnings
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

import httpx2
import pytest
import sqlalchemy as sa
from fastapi import APIRouter
from fastapi.testclient import TestClient
from pydantic import BaseModel
from starlette.applications import Starlette
from starlette.types import Receive, Scope, Send

from app.core.api import Api
from app.core.database import engine
from app.core.logs import JsonFormatter, RequestLog, set_up_logs

API_FOLDER = Path(__file__).parents[2]
EMAIL = "someone@example.com"


class Person(BaseModel):
    email: str


def make_example_api() -> Api:
    set_up_logs()

    router = APIRouter(prefix="/api/people")

    @router.post("/{name}")
    def add_person_twice(name: str, person: Person) -> None:
        del name

        with engine.begin() as connection:
            connection.execute(sa.text("CREATE TEMPORARY TABLE people (email text PRIMARY KEY)"))

            for _ in range(2):
                connection.execute(
                    sa.text("INSERT INTO people VALUES (:email)"), {"email": person.email}
                )

    api = Api()
    api.include_router(router)

    return api


def refuse_to_start() -> None:
    raise RuntimeError(EMAIL) from ValueError(EMAIL)


@asynccontextmanager
async def fail_to_start(_app: Starlette) -> AsyncIterator[None]:
    refuse_to_start()
    yield


def make_api_that_cannot_start() -> Starlette:
    set_up_logs()

    return Starlette(lifespan=fail_to_start)


class BrokenAtItsEnd:
    def __del__(self) -> None:
        raise KeyError(EMAIL)


def break_down() -> None:
    raise TypeError(EMAIL)


def fail_outside_of_a_request() -> None:
    set_up_logs()

    warnings.warn(EMAIL, stacklevel=1)
    logging.getLogger("httpx2").warning("sent to %s", EMAIL)
    logging.getLogger("uvicorn.error").warning("%d", EMAIL)

    BrokenAtItsEnd()

    thread = threading.Thread(target=break_down)
    thread.start()
    thread.join()

    raise ValueError(EMAIL)


@pytest.fixture
def listener() -> Iterator[socket.socket]:
    with socket.create_server(("127.0.0.1", 0)) as server_socket:
        yield server_socket


@contextmanager
def run_server(listener: socket.socket, *target: str) -> Iterator[subprocess.Popen[str]]:
    command = [sys.executable, "-m", "uvicorn", *target]

    with subprocess.Popen(
        [*command, "--fd", str(listener.fileno()), "--no-server-header"],
        cwd=API_FOLDER,
        pass_fds=[listener.fileno()],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    ) as server:
        try:
            yield server
        finally:
            server.kill()


def test_a_server_writes_no_personal_data(listener: socket.socket) -> None:
    address = f"http://127.0.0.1:{listener.getsockname()[1]}"

    with run_server(listener, "tests.core.test_logs:make_example_api", "--factory") as server:
        with httpx2.Client(
            base_url=address, timeout=30, cookies={"session": "secret-cookie"}
        ) as client:
            answers = [
                client.post(
                    "/api/people/secret-path?token=secret-query",
                    json={"email": EMAIL},
                    headers={"X-Forwarded-For": "203.0.113.7"},
                )
                for _ in range(2)
            ]

        server.terminate()
        output, errors = server.communicate(timeout=30)

    lines = [json.loads(line) for line in output.splitlines()]
    requests = [line for line in lines if line["message"] == "request"]
    failures = [line for line in lines if line["message"] == "Exception in ASGI application"]

    assert [answer.status_code for answer in answers] == [500, 500]
    assert errors == ""

    for value in (EMAIL, "secret-path", "secret-query", "secret-cookie", "203.0.113.7"):
        assert value not in output

    assert len({line["request_id"] for line in requests}) == 2
    assert [line["request_id"] for line in failures] == [line["request_id"] for line in requests]

    assert requests[0]["details"].pop("milliseconds") >= 0
    assert requests[0]["details"] == {
        "method": "POST",
        "route": "/api/people/{name}",
        "status": 500,
    }

    assert failures[0]["level"] == "error"
    assert failures[0]["errors"][0]["type"] == "sqlalchemy.exc.IntegrityError"
    assert failures[0]["errors"][1]["type"] == "psycopg.errors.UniqueViolation"
    assert any(
        place.startswith("tests/core/test_logs.py:") and place.endswith(" add_person_twice")
        for place in failures[0]["errors"][0]["places"]
    )


def test_a_failed_start_writes_no_text_of_the_error(listener: socket.socket) -> None:
    target = "tests.core.test_logs:make_api_that_cannot_start"

    with run_server(listener, target, "--factory") as server:
        output, errors = server.communicate(timeout=30)

    assert EMAIL not in output + errors
    assert errors == ""
    assert "Application startup failed. Exiting." in [
        json.loads(line).get("message") for line in output.splitlines()
    ]


def test_the_real_app_writes_only_safe_json_lines(listener: socket.socket) -> None:
    address = f"http://127.0.0.1:{listener.getsockname()[1]}"

    with run_server(listener, "app.main:app") as server:
        with httpx2.Client(base_url=address, timeout=30) as client:
            answer = client.get("/api/health?token=secret-query")

        server.terminate()
        output, errors = server.communicate(timeout=30)

    messages = [json.loads(line).get("message") for line in output.splitlines()]

    assert answer.status_code == 200
    assert errors == ""
    assert "secret-query" not in output
    assert "request" in messages


def test_the_migrations_write_json_lines() -> None:
    process = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "heads"],
        cwd=API_FOLDER,
        capture_output=True,
        text=True,
        check=True,
        timeout=30,
    )
    loggers = [json.loads(line)["logger"] for line in process.stdout.splitlines()]

    assert process.stderr == ""
    assert "alembic.runtime.migration" in loggers


def test_warnings_other_packages_and_crashes_write_no_values() -> None:
    code = "from tests.core.test_logs import fail_outside_of_a_request as run; run()"

    process = subprocess.run(
        [sys.executable, "-c", code],
        cwd=API_FOLDER,
        capture_output=True,
        text=True,
        check=False,
        timeout=30,
    )
    lines = [json.loads(line) for line in process.stdout.splitlines()]
    warning, other, broken, *crashes = lines

    assert process.returncode == 1
    assert process.stderr == ""
    assert EMAIL not in process.stdout
    assert warning["message"].startswith("UserWarning tests/core/test_logs.py:")
    assert other["logger"] == "httpx2"
    assert "message" not in other
    assert broken == {"level": "error", "message": "a log line could not be written"}
    assert [crash["level"] for crash in crashes] == ["critical"] * 3
    assert [crash["errors"][0]["type"] for crash in crashes] == [
        "builtins.KeyError",
        "builtins.TypeError",
        "builtins.ValueError",
    ]


def format_line(**record: object) -> dict[str, object]:
    line: dict[str, object] = json.loads(JsonFormatter().format(logging.makeLogRecord(record)))

    return line


@pytest.mark.parametrize(
    ("record", "message", "details"),
    [
        (
            {"name": "app.songs", "msg": "made %s", "args": (EMAIL,), "details": {"id": 7}},
            "made %s",
            {"id": 7},
        ),
        (
            {"name": "app.songs", "msg": ValueError(EMAIL), "module": "service", "lineno": 3},
            None,
            {"place": "service:3"},
        ),
        ({"name": "alembic.runtime", "msg": "Running %s", "args": ("a1",)}, "Running a1", None),
        (
            {
                "name": "procrastinate.worker",
                "msg": f"Job send(address={EMAIL!r}) ended",
                "action": "job_error",
                "job": {"id": 3, "task_name": "send", "attempts": 1, "task_kwargs": EMAIL},
            },
            "job_error",
            {"id": 3, "task_name": "send", "attempts": 1},
        ),
        (
            {"name": "botocore.auth", "msg": EMAIL, "module": "auth", "lineno": 7},
            None,
            {"place": "auth:7"},
        ),
    ],
)
def test_each_kind_of_logger_writes_only_what_is_safe(
    record: dict[str, object], message: str | None, details: dict[str, object] | None
) -> None:
    line = format_line(**record)

    assert line.get("message") == message
    assert line.get("details") == details


def test_each_linked_error_is_written_one_time() -> None:
    cause = KeyError(EMAIL)
    member = TypeError(EMAIL)
    group = ExceptionGroup(EMAIL, [member, cause])
    group.__cause__ = cause
    cause.__context__ = group

    line = format_line(name="app.songs", msg="failed", exc_info=(ExceptionGroup, group, None))

    assert line["errors"] == [
        {"type": "builtins.ExceptionGroup", "places": []},
        {"type": "builtins.KeyError", "places": []},
        {"type": "builtins.TypeError", "places": []},
    ]


def test_an_error_raised_while_another_was_handled_is_written() -> None:
    error = KeyError(EMAIL)
    error.__context__ = TypeError(EMAIL)

    line = format_line(name="app.songs", msg="failed", exc_info=(KeyError, error, None))

    assert line["errors"] == [
        {"type": "builtins.KeyError", "places": []},
        {"type": "builtins.TypeError", "places": []},
    ]


def test_a_file_that_python_cannot_read_is_named() -> None:
    error = SyntaxError(EMAIL, ("app/songs/tasks.py", 7, None, None))

    line = format_line(name="app.songs", msg="failed", exc_info=(SyntaxError, error, None))

    assert line["errors"] == [{"type": "builtins.SyntaxError", "places": ["app/songs/tasks.py:7"]}]


async def fail_before_the_answer(_scope: Scope, _receive: Receive, _send: Send) -> None:
    raise ValueError(EMAIL)


async def answer_nothing(_scope: Scope, _receive: Receive, send: Send) -> None:
    await send({"type": "http.response.start", "status": 204, "headers": []})
    await send({"type": "http.response.body"})


def test_a_request_without_an_answer_has_no_status(caplog: pytest.LogCaptureFixture) -> None:
    with pytest.raises(ValueError, match=EMAIL):
        TestClient(RequestLog(fail_before_the_answer)).get("/")

    [details] = [record.__dict__["details"] for record in caplog.records if record.msg == "request"]

    assert "status" not in details
    assert details["method"] == "GET"


def test_a_method_that_the_client_made_up_is_not_written(
    caplog: pytest.LogCaptureFixture,
) -> None:
    TestClient(RequestLog(answer_nothing)).request("SECRET-KEY", "/")

    [details] = [record.__dict__["details"] for record in caplog.records if record.msg == "request"]

    assert "method" not in details
    assert details["status"] == 204
