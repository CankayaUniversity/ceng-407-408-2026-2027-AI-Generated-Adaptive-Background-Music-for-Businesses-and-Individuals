import json

import httpx2

from app.clients.language_model import OpenAiLanguageModel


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
        "thinking": False,
    }
