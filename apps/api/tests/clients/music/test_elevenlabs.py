import json
import logging
import traceback
from collections.abc import Callable, Iterator
from decimal import Decimal

import httpx2
import pytest

from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.clients.music.service import (
    MadeSong,
    MusicError,
    MusicService,
    PromptRefused,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
    WrongKey,
    WrongLength,
)

KEY = "secret-key-of-the-service"
AUDIO = b"ID3" + bytes(range(256)) * 4 + b"\r\n\r\n\n\n--\r\n"
SONG_HEADERS = {"song-id": "song-1", "Content-Type": "multipart/mixed; boundary=part"}

type Answer = Callable[[httpx2.Request], httpx2.Response]


def make_content(
    line_end: bytes = b"\r\n", audio: bytes = AUDIO, end: bytes = b"--part--"
) -> bytes:
    return line_end.join(
        [
            b"--part",
            b"Content-Type: application/json",
            b"",
            b'{"song_metadata": {"title": "Rain"}}',
            b"--part",
            b"Content-Type: audio/mpeg",
            b'Content-Disposition: attachment; filename="song.mp3"',
            b"",
            audio,
            end + line_end,
        ]
    )


def connect(answer: Answer) -> MusicService:
    client = httpx2.Client(transport=httpx2.MockTransport(answer))

    return ElevenLabsMusicService(KEY, "model-1", http_client=client)


def make_song(answer: Answer, length_ms: int = 30_000) -> MadeSong:
    return connect(answer).make_song("Soft piano", length_ms, instrumental=True)


def find_error(answer: Answer) -> MusicError:
    sent: list[httpx2.Request] = []

    def note_and_answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        return answer(request)

    with pytest.raises(MusicError) as caught:
        make_song(note_and_answer)

    assert len(sent) == 1
    assert KEY not in repr(caught.value)
    assert KEY not in "".join(traceback.format_exception(caught.value))

    return caught.value


@pytest.mark.parametrize("instrumental", [True, False])
def test_the_request_has_the_address_the_key_and_the_wishes(instrumental: bool) -> None:
    sent: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        return httpx2.Response(200, headers=SONG_HEADERS, content=make_content())

    connect(answer).make_song("Soft piano", 30_000, instrumental=instrumental)

    assert len(sent) == 1
    assert sent[0].method == "POST"
    assert sent[0].url == (
        "https://api.elevenlabs.io/v1/music/detailed?output_format=mp3_44100_128"
    )
    assert sent[0].headers["xi-api-key"] == KEY
    assert sent[0].headers["Content-Type"] == "application/json"
    assert json.loads(sent[0].content) == {
        "prompt": "Soft piano",
        "music_length_ms": 30_000,
        "model_id": "model-1",
        "force_instrumental": instrumental,
        "store_for_inpainting": True,
    }


@pytest.mark.parametrize("line_end", [b"\r\n", b"\n"])
def test_the_audio_and_the_id_come_from_the_answer(line_end: bytes) -> None:
    content = make_content(line_end)
    song = make_song(lambda _: httpx2.Response(200, headers=SONG_HEADERS, content=content))

    assert song == MadeSong(service_id="song-1", audio=AUDIO)


def test_an_answer_without_a_last_boundary_keeps_the_audio() -> None:
    content = make_content().removesuffix(b"\r\n--part--\r\n")
    song = make_song(lambda _: httpx2.Response(200, headers=SONG_HEADERS, content=content))

    assert song.audio == AUDIO


@pytest.mark.parametrize("length_ms", [3_000, 600_000])
def test_the_shortest_and_the_longest_song_are_accepted(length_ms: int) -> None:
    content = make_content()
    song = make_song(
        lambda _: httpx2.Response(200, headers=SONG_HEADERS, content=content), length_ms
    )

    assert song.audio == AUDIO


@pytest.mark.parametrize("length_ms", [-1, 0, 2_999, 600_001])
def test_a_wrong_length_sends_no_request(length_ms: int) -> None:
    sent: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        return httpx2.Response(500)

    with pytest.raises(WrongLength):
        make_song(answer, length_ms)

    assert sent == []


@pytest.mark.parametrize("key", ["", f"{KEY}\n", f" {KEY}", f"{KEY}ğ"])
def test_a_key_that_no_header_can_hold_is_refused_and_not_shown(key: str) -> None:
    with pytest.raises(WrongKey) as caught:
        ElevenLabsMusicService(key, "model-1")

    assert KEY not in repr(caught.value)


@pytest.mark.parametrize(
    ("data", "suggestion"),
    [
        ({"data": {"prompt_suggestion": "Epic rock"}}, "Epic rock"),
        ({"data": {}}, None),
        ({"data": None}, None),
        ({}, None),
    ],
)
@pytest.mark.parametrize("status", [400, 422])
def test_a_refused_prompt_gives_the_suggestion(
    status: int, data: dict[str, object], suggestion: str | None
) -> None:
    body = {"detail": {"status": "bad_prompt", "message": KEY} | data}
    error = find_error(lambda _: httpx2.Response(status, json=body))

    assert isinstance(error, PromptRefused)
    assert error.suggestion == suggestion


@pytest.mark.parametrize("status", [400, 401, 402, 403, 404, 422])
@pytest.mark.parametrize("detail", [{"status": "other", "message": KEY}, [{"msg": KEY}], KEY])
def test_a_refused_request_gives_the_status(status: int, detail: object) -> None:
    error = find_error(lambda _: httpx2.Response(status, json={"detail": detail}))

    assert isinstance(error, ServiceRefused)
    assert error.status == status


def test_a_busy_service_is_different_from_a_refusal() -> None:
    error = find_error(lambda _: httpx2.Response(429, text="busy"))

    assert isinstance(error, ServiceBusy)
    assert not isinstance(error, ServiceRefused)


def fail_with(error: Exception) -> Answer:
    def answer(_request: httpx2.Request) -> httpx2.Response:
        raise error

    return answer


@pytest.mark.parametrize(
    "failure", [httpx2.ConnectError, httpx2.ConnectTimeout, httpx2.PoolTimeout]
)
def test_a_failed_connection_starts_no_work(failure: type[httpx2.TransportError]) -> None:
    assert isinstance(find_error(fail_with(failure(KEY))), ServiceUnreachable)


@pytest.mark.parametrize(
    "failure",
    [
        httpx2.ReadTimeout,
        httpx2.WriteTimeout,
        httpx2.ReadError,
        httpx2.WriteError,
        httpx2.RemoteProtocolError,
    ],
)
def test_a_failure_after_the_request_is_unknown(failure: type[httpx2.TransportError]) -> None:
    assert isinstance(find_error(fail_with(failure(KEY))), ResultUnknown)


def test_a_connection_that_stops_in_the_audio_is_unknown() -> None:
    def stop_in_the_audio() -> Iterator[bytes]:
        yield make_content()[:200]

        raise httpx2.ReadError(KEY)

    error = find_error(
        lambda _: httpx2.Response(200, headers=SONG_HEADERS, content=stop_in_the_audio())
    )

    assert isinstance(error, ResultUnknown)


@pytest.mark.parametrize("status", [302, 408, 409, 500, 502, 503, 504])
def test_a_status_that_does_not_name_the_result_is_unknown(status: int) -> None:
    assert isinstance(find_error(lambda _: httpx2.Response(status, text=KEY)), ResultUnknown)


@pytest.mark.parametrize(
    ("headers", "content"),
    [
        ({}, make_content()),
        ({"song-id": ""}, make_content()),
        (SONG_HEADERS, b""),
        (SONG_HEADERS, b'{"detail": "text"}'),
        (SONG_HEADERS, b"--part\r\nContent-Type: application/json\r\n\r\n{}\r\n"),
        (SONG_HEADERS, make_content(audio=b"")),
    ],
)
def test_an_unreadable_answer_is_unknown(headers: dict[str, str], content: bytes) -> None:
    error = find_error(lambda _: httpx2.Response(200, headers=headers, content=content))

    assert isinstance(error, ResultUnknown)


def test_the_key_is_not_in_the_logs(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.DEBUG):
        make_song(lambda _: httpx2.Response(200, headers=SONG_HEADERS, content=make_content()))
        find_error(lambda _: httpx2.Response(401, json={"detail": KEY}))

    assert caplog.records
    assert KEY not in caplog.text


@pytest.mark.parametrize(
    ("length_ms", "price"), [(30_000, "0.075"), (60_000, "0.15"), (300_000, "0.75")]
)
def test_the_price_follows_the_length(length_ms: int, price: str) -> None:
    service: MusicService = ElevenLabsMusicService(KEY, "model-1")

    assert service.find_price(length_ms) == Decimal(price)
