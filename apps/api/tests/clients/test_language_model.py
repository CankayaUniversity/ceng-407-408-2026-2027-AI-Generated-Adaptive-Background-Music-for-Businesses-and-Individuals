import json

import httpx2

from app.clients.language_model import OpenAiLanguageModel


def test_photo_and_extra_fields_are_sent() -> None:
    sent: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        message = {"role": "assistant", "content": "{}"}
        choice = {"index": 0, "finish_reason": "stop", "message": message}
        body = {"id": "1", "object": "chat.completion", "created": 0, "model": "m"}

        return httpx2.Response(200, json=body | {"choices": [choice]})

    language_model = OpenAiLanguageModel(
        "http://model.test/v1",
        "key",
        "m",
        extra_fields={"thinking": False},
        http_client=httpx2.Client(transport=httpx2.MockTransport(answer)),
    )

    assert language_model.ask_about_photo("Look", "data:image/jpeg;base64,cGhvdG8=") == "{}"

    body = json.loads(sent[0].content)

    assert body["thinking"] is False
    assert body["messages"][1]["content"][0]["type"] == "image_url"
