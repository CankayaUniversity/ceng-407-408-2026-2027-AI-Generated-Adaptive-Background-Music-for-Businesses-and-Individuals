import json

import httpx2
import pytest

from app.clients.language_model import (
    OWN_FIELDS,
    LanguageModelRefused,
    LanguageModelUnavailable,
    OpenAiLanguageModel,
)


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
        http_client=httpx2.Client(transport=httpx2.MockTransport(answer)),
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

    client = httpx2.Client(transport=httpx2.MockTransport(answer))

    return OpenAiLanguageModel("http://model.test/v1", "key", "m", http_client=client), sent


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


def test_the_service_is_the_name_of_the_computer() -> None:
    assert connect([]).service == "model.test"
