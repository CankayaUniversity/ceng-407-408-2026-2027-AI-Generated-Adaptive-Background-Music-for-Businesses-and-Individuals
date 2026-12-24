from collections.abc import Iterator
from enum import Enum
from hashlib import sha256
from http import HTTPStatus
from typing import NotRequired, Protocol, TypedDict, Unpack, override, runtime_checkable
from uuid import uuid4

import boto3
from botocore.config import Config
from botocore.exceptions import (
    ClientError,
    ConnectionClosedError,
    ConnectTimeoutError,
    EndpointConnectionError,
    ReadTimeoutError,
)
from fastapi import Request
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.types import Receive, Scope, Send

from app.core.config import read_storage_user
from app.core.errors import AppError

STORAGE_ADDRESS = "http://storage:8333"
BUCKET = "media"
CHUNK_SIZE = 64 * 1024
KEPT_CONNECTIONS = 100


class FileType(Enum):
    MP3 = "audio/mpeg"
    FLAC = "audio/flac"
    WAV = "audio/wav"
    WEBP = "image/webp"


class NoSuchPart(AppError):
    status = HTTPStatus.RANGE_NOT_SATISFIABLE
    code = "no_such_part"


class StorageUnavailable(Exception):
    pass


class ObjectName(TypedDict):
    Bucket: str
    Key: str


class PutRequest(ObjectName):
    Body: bytes
    ContentType: str


class GetRequest(ObjectName):
    Range: NotRequired[str]


class ObjectStore(Protocol):
    def put_object(self, **request: Unpack[PutRequest]) -> object: ...

    def get_object(self, **request: Unpack[GetRequest]) -> object: ...

    def delete_object(self, **request: Unpack[ObjectName]) -> object: ...


@runtime_checkable
class Body(Protocol):
    def iter_chunks(self, chunk_size: int) -> Iterator[bytes]: ...

    def close(self) -> None: ...


class StoredFile(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True)

    body: Body = Field(alias="Body")
    content_type: FileType = Field(alias="ContentType")
    content_length: int = Field(alias="ContentLength")
    content_range: str | None = Field(alias="ContentRange", default=None)


class RefusalReason(BaseModel):
    code: str = Field(alias="Code")


class RefusalMetadata(BaseModel):
    status: int = Field(alias="HTTPStatusCode")
    headers: dict[str, str] = Field(alias="HTTPHeaders")


class Refusal(BaseModel):
    reason: RefusalReason = Field(alias="Error")
    metadata: RefusalMetadata = Field(alias="ResponseMetadata")


def connect_to_storage() -> ObjectStore:
    user = read_storage_user()

    store: ObjectStore = boto3.client(
        "s3",
        endpoint_url=STORAGE_ADDRESS,
        aws_access_key_id=user.access_key,
        aws_secret_access_key=user.secret_key.get_secret_value(),
        config=Config(
            connect_timeout=3,
            read_timeout=10,
            retries={"total_max_attempts": 2},
            max_pool_connections=KEPT_CONNECTIONS,
        ),
    )

    return store


store = connect_to_storage()


def create_file_name() -> str:
    return uuid4().hex


def save_file(name: str, content: bytes, file_type: FileType) -> None:
    try:
        store.put_object(Bucket=BUCKET, Key=name, Body=content, ContentType=file_type.value)
    except (
        ConnectionClosedError,
        ConnectTimeoutError,
        EndpointConnectionError,
        ReadTimeoutError,
    ) as error:
        raise StorageUnavailable from error
    except ClientError as error:
        refusal = Refusal.model_validate(error.response)

        if refusal.metadata.status < HTTPStatus.INTERNAL_SERVER_ERROR:
            raise

        raise StorageUnavailable from error


def delete_file(name: str) -> None:
    store.delete_object(Bucket=BUCKET, Key=name)


def read_file(name: str) -> bytes | None:
    try:
        answer = store.get_object(Bucket=BUCKET, Key=name)
    except ClientError as error:
        if Refusal.model_validate(error.response).reason.code != "NoSuchKey":
            raise

        return None

    body = StoredFile.model_validate(answer).body

    try:
        return b"".join(body.iter_chunks(CHUNK_SIZE))
    finally:
        body.close()


def open_file(wanted: GetRequest) -> StoredFile:
    try:
        answer = store.get_object(**wanted)
    except ClientError as error:
        refusal = Refusal.model_validate(error.response)

        if refusal.reason.code != "InvalidRange":
            raise

        content_range = refusal.metadata.headers["content-range"]

        raise NoSuchPart(headers={"Content-Range": content_range}) from error

    return StoredFile.model_validate(answer)


class FileAnswer(StreamingResponse):
    def __init__(self, file: StoredFile, headers: dict[str, str]) -> None:
        status = HTTPStatus.OK

        if file.content_range:
            status = HTTPStatus.PARTIAL_CONTENT
            headers = headers | {"Content-Range": file.content_range}

        super().__init__(
            file.body.iter_chunks(CHUNK_SIZE),
            status,
            headers | {"Content-Length": str(file.content_length)},
            file.content_type.value,
        )

        self.body_of_file = file.body

    @override
    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        try:
            await super().__call__(scope, receive, send)
        finally:
            self.body_of_file.close()


def send_file(name: str, request: Request) -> Response:
    tag = f'"{sha256(name.encode()).hexdigest()}"'
    headers = {"Cache-Control": "private, no-cache", "ETag": tag}

    if tag in request.headers.get("if-none-match", ""):
        return Response(status_code=HTTPStatus.NOT_MODIFIED, headers=headers)

    wanted: GetRequest = {"Bucket": BUCKET, "Key": name}
    wanted_range = request.headers.get("range")

    if wanted_range and request.headers.get("if-range", tag) == tag:
        wanted["Range"] = wanted_range

    return FileAnswer(open_file(wanted), headers | {"Accept-Ranges": "bytes"})
