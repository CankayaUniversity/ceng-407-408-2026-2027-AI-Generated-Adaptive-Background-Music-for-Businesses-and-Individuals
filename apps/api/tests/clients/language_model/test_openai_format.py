import json

import httpx2
import pytest

from app.clients.language_model.openai_format import OWN_FIELDS, OpenAiFormatModel
from app.clients.language_model.service import LanguageModelRefused
from tests.clients.language_model.samples import KEY, QUESTION, connect_openai_format

INSTRUCTIONS = (
    "Plan a song\n"
    "Answer with one JSON object that follows this JSON schema:\n"
    '{"type": "object", "properties": {}}'
)


def connect(sent: list[httpx2.Request]) -> OpenAiFormatModel:
    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        message = {"role": "assistant", "content": "{}"}
        choice = {"index": 0, "finish_reason": "stop", "message": message}
        body = {"id": "1", "object": "chat.completion", "created": 0, "model": "m"}

        return httpx2.Response(200, json=body | {"choices": [choice]})

    return connect_openai_format(answer, thinking=False)


def test_a_photo_and_the_extra_fields_are_sent() -> None:
    sent: list[httpx2.Request] = []

    assert connect(sent).ask_about_photo(QUESTION, b"photo") == "{}"

    body = json.loads(sent[0].content)

    assert body["thinking"] is False
    assert body["messages"][1]["content"] == [
        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64,cGhvdG8="}}
    ]


def test_a_text_is_sent_apart_from_the_instructions() -> None:
    sent: list[httpx2.Request] = []

    assert connect(sent).ask_about_text(QUESTION, "soft piano") == "{}"

    assert len(sent) == 1
    assert sent[0].url == "http://model.test/v1/chat/completions"
    assert sent[0].headers["Authorization"] == f"Bearer {KEY}"
    assert json.loads(sent[0].content) == {
        "model": "m",
        "messages": [
            {"role": "system", "content": INSTRUCTIONS},
            {"role": "user", "content": "soft piano"},
        ],
        "response_format": {"type": "json_object"},
        "stream": False,
        "thinking": False,
    }


def test_the_list_of_own_fields_is_what_the_request_has() -> None:
    sent: list[httpx2.Request] = []

    connect(sent).ask_about_text(QUESTION, "soft piano")

    assert json.loads(sent[0].content).keys() - {"thinking"} == OWN_FIELDS


def test_the_service_is_the_name_of_the_computer() -> None:
    assert connect([]).service == "model.test"


def test_an_answer_without_a_choice_is_a_refusal() -> None:
    language_model = connect_openai_format(lambda _: httpx2.Response(200, json={"choices": []}))

    with pytest.raises(LanguageModelRefused):
        language_model.ask_about_text(QUESTION, "soft piano")
