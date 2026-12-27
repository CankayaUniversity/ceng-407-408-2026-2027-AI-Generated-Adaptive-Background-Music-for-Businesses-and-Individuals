import asyncio
from collections.abc import AsyncIterator, Callable
from time import monotonic

import httpx2
import pytest

from app.clients.language_model.service import (
    WHILE_A_PERSON_WAITS,
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
    Pace,
)
from tests.clients.language_model.samples import (
    KEY,
    QUESTION,
    Answer,
    connect_claude,
    connect_openai_format,
)

JSON = {"Content-Type": "application/json"}

type Connect = Callable[[Answer, Pace], LanguageModel]

pytestmark = pytest.mark.parametrize(
    "connect", [connect_openai_format, connect_claude], ids=["the OpenAI format", "Claude"]
)


def fail_with(failure: int | type[httpx2.TransportError], sent: list[int]) -> Answer:
    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(1)

        if isinstance(failure, int):
            return httpx2.Response(failure, json={"error": {"type": "error", "message": KEY}})

        raise failure(KEY, request=request)

    return answer


@pytest.mark.parametrize("failure", [httpx2.ReadTimeout, httpx2.ConnectError, 429, 500, 503, 529])
def test_a_model_that_does_not_answer_can_be_asked_later(
    connect: Connect, failure: int | type[httpx2.TransportError]
) -> None:
    sent: list[int] = []
    language_model = connect(fail_with(failure, sent), WHILE_A_PERSON_WAITS)

    with pytest.raises(LanguageModelUnavailable):
        language_model.ask_about_text(QUESTION, "soft piano")

    assert len(sent) == 1


@pytest.mark.parametrize("status", [400, 401, 402, 403, 404, 413])
def test_a_refused_question_is_different(connect: Connect, status: int) -> None:
    language_model = connect(fail_with(status, []), WHILE_A_PERSON_WAITS)

    with pytest.raises(LanguageModelRefused) as caught:
        language_model.ask_about_text(QUESTION, "soft piano")

    assert KEY not in repr(caught.value)


async def send_blank_lines() -> AsyncIterator[bytes]:
    for _ in range(20):
        yield b"\n"

        await asyncio.sleep(0.1)

    yield b"{}"


def test_blank_lines_do_not_make_the_time_longer(connect: Connect) -> None:
    language_model = connect(
        lambda _: httpx2.Response(200, content=send_blank_lines(), headers=JSON),
        Pace(seconds=0.3, effort="low"),
    )
    start = monotonic()

    with pytest.raises(LanguageModelUnavailable):
        language_model.ask_about_text(QUESTION, "soft piano")

    assert monotonic() - start < 1


@pytest.mark.parametrize(
    "response",
    [
        httpx2.Response(200, html="<h1>Welcome</h1>"),
        httpx2.Response(200, json={"error": "key"}),
        httpx2.Response(200, content=b"{bad", headers=JSON),
        httpx2.Response(200, content=b"\xff", headers=JSON),
    ],
    ids=["a web page", "an error", "half an answer", "no text"],
)
def test_an_address_that_is_not_a_model_is_a_refusal(
    connect: Connect, response: httpx2.Response
) -> None:
    language_model = connect(lambda _: response, WHILE_A_PERSON_WAITS)

    with pytest.raises(LanguageModelRefused):
        language_model.ask_about_text(QUESTION, "soft piano")
