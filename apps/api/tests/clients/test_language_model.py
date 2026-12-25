import asyncio
import json
from collections.abc import AsyncIterator
from time import monotonic

import httpx2
import pytest

from app.clients.language_model import (
    OWN_FIELDS,
    LanguageModelRefused,
    LanguageModelUnavailable,
    OpenAiLanguageModel,
    OpenAiSongPlanner,
)

JSON = {"Content-Type": "application/json"}


def connect(sent: list[httpx2.Request]) -> OpenAiLanguageModel:
    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        message = {"role": "assistant", "content": "{}"}
        choice = {"index": 0, "finish_reason": "stop", "message": message}
        body = {"id": "1", "object": "chat.completion", "created": 0, "model": "m"}

        return httpx2.Response(200, json=body | {"choices": [choice]})

    return OpenAiLanguageModel(
        "http://model.test/v1",
        "key",
        "m",
        extra_fields={"thinking": False},
        transport=httpx2.MockTransport(answer),
    )


def test_photo_and_extra_fields_are_sent() -> None:
    sent: list[httpx2.Request] = []

    language_model = connect(sent)

    assert language_model.ask_about_photo("Look", "data:image/jpeg;base64,cGhvdG8=") == "{}"

    body = json.loads(sent[0].content)

    assert body["thinking"] is False
    assert body["messages"][1]["content"][0]["type"] == "image_url"


def test_a_text_is_sent_apart_from_the_instructions() -> None:
    sent: list[httpx2.Request] = []

    assert connect(sent).ask_about_text("Plan a song", "soft piano") == "{}"

    assert len(sent) == 1
    assert sent[0].url == "http://model.test/v1/chat/completions"
    assert sent[0].headers["Authorization"] == "Bearer key"
    assert json.loads(sent[0].content) == {
        "model": "m",
        "messages": [
            {"role": "system", "content": "Plan a song"},
            {"role": "user", "content": "soft piano"},
        ],
        "response_format": {"type": "json_object"},
        "stream": False,
        "thinking": False,
    }


def test_the_list_of_own_fields_is_what_the_request_has() -> None:
    sent: list[httpx2.Request] = []

    connect(sent).ask_about_text("Plan a song", "soft piano")

    assert json.loads(sent[0].content).keys() - {"thinking"} == OWN_FIELDS


def fail_with(failure: int | type[httpx2.TransportError]) -> tuple[OpenAiLanguageModel, list[int]]:
    sent: list[int] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(1)

        if isinstance(failure, int):
            return httpx2.Response(failure, json={"error": {"message": "key"}})

        raise failure("key", request=request)

    transport = httpx2.MockTransport(answer)

    return OpenAiLanguageModel("http://model.test/v1", "key", "m", transport=transport), sent


@pytest.mark.parametrize("failure", [httpx2.ReadTimeout, httpx2.ConnectError, 429, 500, 503])
def test_a_model_that_does_not_answer_can_be_asked_later(
    failure: int | type[httpx2.TransportError],
) -> None:
    language_model, sent = fail_with(failure)

    with pytest.raises(LanguageModelUnavailable):
        language_model.ask_about_text("Plan a song", "soft piano")

    assert len(sent) == 1


@pytest.mark.parametrize("status", [400, 401, 402, 404])
def test_a_refused_question_is_different(status: int) -> None:
    language_model, _ = fail_with(status)

    with pytest.raises(LanguageModelRefused) as caught:
        language_model.ask_about_text("Plan a song", "soft piano")

    assert "key" not in repr(caught.value)


@pytest.mark.parametrize(("kind", "seconds"), [(OpenAiLanguageModel, 12), (OpenAiSongPlanner, 60)])
def test_a_plan_of_songs_gets_more_time_than_a_direct_answer(
    kind: type[OpenAiLanguageModel], seconds: int
) -> None:
    assert kind("http://model.test/v1", "key", "m").timeout_seconds == seconds


async def send_blank_lines() -> AsyncIterator[bytes]:
    for _ in range(20):
        yield b"\n"

        await asyncio.sleep(0.1)

    yield b"{}"


def test_blank_lines_do_not_make_the_time_longer(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(OpenAiLanguageModel, "timeout_seconds", 0.3)

    transport = httpx2.MockTransport(
        lambda _: httpx2.Response(200, content=send_blank_lines(), headers=JSON)
    )
    language_model = OpenAiLanguageModel("http://model.test", "key", "m", transport=transport)
    start = monotonic()

    with pytest.raises(LanguageModelUnavailable):
        language_model.ask_about_text("Plan a song", "soft piano")

    assert monotonic() - start < 1


def test_the_service_is_the_name_of_the_computer() -> None:
    assert connect([]).service == "model.test"


@pytest.mark.parametrize(
    "response",
    [
        httpx2.Response(200, html="<h1>Welcome</h1>"),
        httpx2.Response(200, json={"error": "key"}),
        httpx2.Response(200, json={"choices": []}),
        httpx2.Response(200, content=b"{bad", headers=JSON),
        httpx2.Response(200, content=b"\xff", headers=JSON),
    ],
    ids=["a web page", "an error", "no answer", "half an answer", "no text"],
)
def test_an_address_that_is_not_a_model_is_a_refusal(response: httpx2.Response) -> None:
    transport = httpx2.MockTransport(lambda _: response)
    language_model = OpenAiLanguageModel("http://model.test", "key", "m", transport=transport)

    with pytest.raises(LanguageModelRefused):
        language_model.ask_about_text("Plan a song", "soft piano")
