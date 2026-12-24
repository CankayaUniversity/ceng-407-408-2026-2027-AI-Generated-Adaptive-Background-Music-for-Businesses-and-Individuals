import json
import logging
import logging.config
import sys
import threading
import traceback
import warnings
from collections.abc import Mapping
from contextvars import ContextVar
from datetime import UTC, datetime
from http import HTTPMethod
from time import perf_counter
from types import TracebackType
from typing import TextIO, override
from uuid import uuid4

from fastapi.routing import APIRoute
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.modules import API_FOLDER

JOB_FIELDS = ("id", "task_name", "attempts")
FAILED_LINE = json.dumps({"level": "error", "message": "a log line could not be written"})

request_id: ContextVar[str | None] = ContextVar("request_id", default=None)

logger = logging.getLogger(__name__)


def leave_out_blanks(values: Mapping[str, object]) -> dict[str, object]:
    return {name: value for name, value in values.items() if value is not None}


def read_single_line(record: logging.LogRecord) -> str | None:
    text = record.getMessage().strip()

    return None if "\n" in text else text


def read_record(record: logging.LogRecord) -> tuple[object, object]:
    match record.name.partition(".")[0]:
        case "app" if isinstance(record.msg, str):
            return record.msg, record.__dict__.get("details")
        case "alembic" | "py" | "uvicorn":
            return read_single_line(record), None
        case "procrastinate":
            job: object = record.__dict__.get("job")
            details = {name: job[name] for name in JOB_FIELDS} if isinstance(job, dict) else None

            return record.__dict__.get("action"), details
        case _:
            return None, {"place": f"{record.module}:{record.lineno}"}


def find_linked_errors(error: BaseException) -> list[BaseException]:
    found = [error]

    for current in found:
        members = current.exceptions if isinstance(current, BaseExceptionGroup) else ()

        for linked in (current.__cause__, current.__context__, *members):
            if linked is not None and linked not in found:
                found.append(linked)

    return found


def shorten_path(path: str) -> str:
    return path.rpartition("site-packages/")[2].removeprefix(f"{API_FOLDER}/")


def describe_error(error: BaseException) -> dict[str, object]:
    kind = type(error)

    places = [
        f"{shorten_path(frame.f_code.co_filename)}:{line} {frame.f_code.co_name}"
        for frame, line in traceback.walk_tb(error.__traceback__)
    ]

    if isinstance(error, SyntaxError) and error.filename:
        places.append(f"{shorten_path(error.filename)}:{error.lineno}")

    return {"type": f"{kind.__module__}.{kind.__qualname__}", "places": places}


def describe_errors(error: BaseException | None) -> list[dict[str, object]] | None:
    return None if error is None else [describe_error(found) for found in find_linked_errors(error)]


class JsonFormatter(logging.Formatter):
    @override
    def format(self, record: logging.LogRecord) -> str:
        message, details = read_record(record)
        error = record.exc_info[1] if record.exc_info else None

        line = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname.lower(),
            "logger": record.name,
            "message": message,
            "request_id": request_id.get(),
            "details": details,
            "errors": describe_errors(error),
        }

        return json.dumps(leave_out_blanks(line))


class JsonHandler(logging.StreamHandler[TextIO]):
    def __init__(self) -> None:
        super().__init__(sys.stdout)

        self.setFormatter(JsonFormatter())

    @override
    def handleError(self, record: logging.LogRecord) -> None:
        self.stream.write(f"{FAILED_LINE}\n")
        self.flush()


def log_uncaught_error(
    _kind: type[BaseException], error: BaseException | None, _trace: TracebackType | None
) -> None:
    logger.critical("uncaught error", exc_info=error)


def log_error_without_a_caller(details: threading.ExceptHookArgs | sys.UnraisableHookArgs) -> None:
    log_uncaught_error(details.exc_type, details.exc_value, details.exc_traceback)


def format_warning(
    message: Warning | str,
    category: type[Warning],
    filename: str,
    lineno: int,
    line: str | None = None,
) -> str:
    del message, line

    return f"{category.__name__} {shorten_path(filename)}:{lineno}"


def set_up_logs() -> None:
    logging.config.dictConfig(
        {
            "version": 1,
            "disable_existing_loggers": False,
            "handlers": {"stdout": {"()": JsonHandler}},
            "root": {"level": "INFO", "handlers": ["stdout"]},
            "loggers": {
                "uvicorn": {"propagate": True},
                "uvicorn.access": {"propagate": False},
            },
        }
    )
    logging.captureWarnings(True)

    warnings.formatwarning = format_warning

    sys.excepthook = log_uncaught_error
    sys.unraisablehook = log_error_without_a_caller
    threading.excepthook = log_error_without_a_caller


def write_request_line(scope: Scope, status: int | None, seconds: float) -> None:
    route: object = scope.get("route")

    method = scope["method"]

    details = {
        "method": method if method in HTTPMethod else None,
        "route": route.path if isinstance(route, APIRoute) else None,
        "status": status,
        "milliseconds": round(seconds * 1000),
    }

    logger.info("request", extra={"details": leave_out_blanks(details)})


class RequestLog:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)

            return

        request_id.set(uuid4().hex)
        started = perf_counter()
        status: int | None = None

        async def send_and_note(message: Message) -> None:
            nonlocal status

            if message["type"] == "http.response.start":
                status = message["status"]

            await send(message)

        try:
            await self.app(scope, receive, send_and_note)
        finally:
            write_request_line(scope, status, perf_counter() - started)
