import asyncio
import logging
from hashlib import sha256

import httpx2
import pytest
from botocore.exceptions import (
    ClientError,
    ConnectionClosedError,
    ConnectTimeoutError,
    EndpointConnectionError,
    ReadTimeoutError,
)
from botocore.response import StreamingBody
from fastapi import Request
from fastapi.responses import Response
from fastapi.testclient import TestClient
from starlette.types import Message, Scope, Send

from app.clients.storage import (
    BUCKET,
    STORAGE_ADDRESS,
    FileType,
    StorageUnavailable,
    create_file_name,
    delete_file,
    read_file,
    save_file,
    send_file,
    store,
)
from app.core.api import Api
from app.core.language import TEXTS, Language

CONTENT = bytes(range(250)) * 4
LARGE_CONTENT = bytes(1024 * 1024)
LISTENERS = 40

api = Api()


@api.get("/files/{name}")
def answer_with_file(name: str, request: Request) -> Response:
    return send_file(name, request)


client = TestClient(api, raise_server_exceptions=False)


def add_file(content: bytes, file_type: FileType) -> str:
    name = create_file_name()
    save_file(name, content, file_type)

    return name


@pytest.fixture(scope="module")
def name() -> str:
    return add_file(CONTENT, FileType.MP3)


def ask(name: str, **headers: str) -> httpx2.Response:
    sent = {header.replace("_", "-"): value for header, value in headers.items()}

    return client.get(f"/files/{name}", headers=sent)


@pytest.mark.parametrize("file_type", FileType)
def test_a_saved_file_comes_back_with_its_type(file_type: FileType) -> None:
    response = ask(add_file(CONTENT, file_type))

    assert response.status_code == 200
    assert response.content == CONTENT
    assert response.headers["Content-Type"] == file_type.value
    assert response.headers["Content-Length"] == "1000"
    assert response.headers["Accept-Ranges"] == "bytes"
    assert response.headers["Cache-Control"] == "private, no-cache"


def fail_to_save(monkeypatch: pytest.MonkeyPatch, error: Exception) -> None:
    def fail(**_: object) -> None:
        raise error

    monkeypatch.setattr(store, "put_object", fail)

    add_file(CONTENT, FileType.MP3)


def refuse_with(status: int) -> ClientError:
    metadata = {"HTTPStatusCode": status, "HTTPHeaders": {}}

    return ClientError({"Error": {"Code": "example"}, "ResponseMetadata": metadata}, "PutObject")


@pytest.mark.parametrize(
    "error",
    [
        EndpointConnectionError(endpoint_url=STORAGE_ADDRESS),
        ConnectTimeoutError(endpoint_url=STORAGE_ADDRESS),
        ReadTimeoutError(endpoint_url=STORAGE_ADDRESS),
        ConnectionClosedError(endpoint_url=STORAGE_ADDRESS),
        refuse_with(500),
        refuse_with(503),
    ],
)
def test_a_storage_that_does_not_work_has_its_own_error(
    monkeypatch: pytest.MonkeyPatch, error: Exception
) -> None:
    with pytest.raises(StorageUnavailable):
        fail_to_save(monkeypatch, error)


@pytest.mark.parametrize("status", [400, 403, 404])
def test_a_refusal_of_the_storage_stays_as_it_is(
    monkeypatch: pytest.MonkeyPatch, status: int
) -> None:
    with pytest.raises(ClientError):
        fail_to_save(monkeypatch, refuse_with(status))


def test_a_deleted_file_is_gone() -> None:
    name = add_file(LARGE_CONTENT, FileType.MP3)

    assert read_file(name) == LARGE_CONTENT

    delete_file(name)

    assert read_file(name) is None


def test_each_file_gets_a_new_name() -> None:
    assert create_file_name() != create_file_name()


@pytest.mark.parametrize(
    ("wanted", "first", "last"),
    [
        ("bytes=0-99", 0, 99),
        ("bytes=400-499", 400, 499),
        ("bytes=900-", 900, 999),
        ("bytes=-100", 900, 999),
    ],
)
def test_a_listener_can_ask_for_a_part(name: str, wanted: str, first: int, last: int) -> None:
    response = ask(name, range=wanted)

    assert response.status_code == 206
    assert response.content == CONTENT[first : last + 1]
    assert response.headers["Content-Range"] == f"bytes {first}-{last}/1000"
    assert response.headers["Content-Length"] == str(last - first + 1)


def test_a_part_after_the_end_is_refused_with_the_size(name: str) -> None:
    response = ask(name, range="bytes=1000-")

    assert response.status_code == 416
    assert response.headers["Content-Range"] == "bytes */1000"
    assert response.json() == {
        "code": "no_such_part",
        "message": TEXTS[Language.TURKISH]["errors"]["no_such_part"],
    }


@pytest.mark.parametrize("sent", ["{}", "W/{}", '"old", {}'])
def test_a_file_that_the_browser_has_is_not_sent_again(name: str, sent: str) -> None:
    tag = ask(name).headers["ETag"]
    response = ask(name, if_none_match=sent.format(tag))

    assert response.status_code == 304
    assert response.content == b""
    assert response.headers["ETag"] == tag
    assert response.headers["Cache-Control"] == "private, no-cache"


def test_the_copy_of_another_file_is_not_accepted(name: str) -> None:
    other_tag = ask(add_file(CONTENT, FileType.MP3)).headers["ETag"]
    response = ask(name, if_none_match=other_tag)

    assert other_tag != ask(name).headers["ETag"]
    assert response.status_code == 200


def test_a_current_copy_is_confirmed_without_the_storage() -> None:
    lost_name = "0" * 32
    tag = f'"{sha256(lost_name.encode()).hexdigest()}"'

    assert ask(lost_name, if_none_match=tag).status_code == 304


def test_an_old_copy_gets_the_whole_file(name: str) -> None:
    response = ask(name, range="bytes=0-99", if_range='"old"')

    assert response.status_code == 200
    assert response.content == CONTENT


def test_a_current_copy_gets_the_part(name: str) -> None:
    tag = ask(name).headers["ETag"]

    assert ask(name, range="bytes=0-99", if_range=tag).status_code == 206


def test_a_lost_file_is_our_failure() -> None:
    assert ask("0" * 32).status_code == 500


@pytest.mark.parametrize("wanted", ["bytes=0-", "bytes=1000-"])
def test_an_answer_does_not_show_where_the_file_is(name: str, wanted: str) -> None:
    response = ask(name, range=wanted)
    shown = f"{response.headers} {response.content!r}".lower()

    for secret in (name, BUCKET + "/", "storage", "bucket", "seaweed", "amz", "s3"):
        assert secret not in shown


def test_the_storage_refuses_a_request_without_a_key(name: str) -> None:
    assert httpx2.get(f"{STORAGE_ADDRESS}/{BUCKET}/{name}").status_code == 403


async def listen(name: str, send: Send, leaves: asyncio.Event) -> None:
    async def receive() -> Message:
        await leaves.wait()

        return {"type": "http.disconnect"}

    scope: Scope = {
        "type": "http",
        "asgi": {"spec_version": "2.3"},
        "method": "GET",
        "path": f"/files/{name}",
        "query_string": b"",
        "headers": [],
    }

    async with asyncio.timeout(10):
        await api(scope, receive, send)


@pytest.fixture
def closed_bodies(monkeypatch: pytest.MonkeyPatch) -> list[StreamingBody]:
    closed: list[StreamingBody] = []
    close = StreamingBody.close

    def note_and_close(body: StreamingBody) -> None:
        closed.append(body)
        close(body)

    monkeypatch.setattr(StreamingBody, "close", note_and_close)

    return closed


def test_a_large_file_is_sent_in_parts() -> None:
    parts: list[bytes] = []

    async def send(message: Message) -> None:
        if message["type"] == "http.response.body":
            parts.append(message["body"])

    name = add_file(LARGE_CONTENT, FileType.FLAC)

    asyncio.run(listen(name, send, asyncio.Event()))

    assert b"".join(parts) == LARGE_CONTENT
    assert max(len(part) for part in parts) < len(LARGE_CONTENT)


def test_the_storage_is_released_when_a_listener_stops(closed_bodies: list[StreamingBody]) -> None:
    leaves = asyncio.Event()
    statuses: list[int] = []

    async def send(message: Message) -> None:
        if message["type"] == "http.response.start":
            statuses.append(message["status"])
        elif statuses == [200]:
            leaves.set()
            await asyncio.Event().wait()

    name = add_file(LARGE_CONTENT, FileType.FLAC)

    asyncio.run(listen(name, send, leaves))

    assert statuses == [200]
    assert len(closed_bodies) == 1


def test_the_storage_is_released_when_sending_fails(closed_bodies: list[StreamingBody]) -> None:
    async def send(message: Message) -> None:
        if message["type"] == "http.response.body":
            raise ConnectionResetError

    name = add_file(LARGE_CONTENT, FileType.FLAC)

    with pytest.raises(ConnectionResetError):
        asyncio.run(listen(name, send, asyncio.Event()))

    assert len(closed_bodies) == 1


async def listen_all_at_once(name: str) -> None:
    all_listen = asyncio.Barrier(LISTENERS)

    async def listen_to_the_end() -> None:
        parts: list[bytes] = []

        async def send(message: Message) -> None:
            if message["type"] != "http.response.body":
                return

            if not parts:
                await all_listen.wait()

            parts.append(message["body"])

        await listen(name, send, asyncio.Event())

        assert b"".join(parts) == LARGE_CONTENT

    await asyncio.gather(*(listen_to_the_end() for _ in range(LISTENERS)))


def test_many_listeners_at_once_give_no_warning(caplog: pytest.LogCaptureFixture) -> None:
    name = add_file(LARGE_CONTENT, FileType.FLAC)

    with caplog.at_level(logging.WARNING):
        asyncio.run(listen_all_at_once(name))

    assert not caplog.records
