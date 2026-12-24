import json
from collections.abc import Callable
from typing import Any, Literal, Protocol, TypedDict

import httpx2
from openai import (
    APIConnectionError,
    APIError,
    InternalServerError,
    OpenAI,
    RateLimitError,
)
from openai.types.chat import ChatCompletionContentPartParam, ChatCompletionMessageParam
from openai.types.shared_params import ResponseFormatJSONObject
from pydantic import ValidationError

from app.core.errors import AppError

TIMEOUT_SECONDS = 12
ATTEMPTS = 2


class RequestFields(TypedDict):
    model: str
    messages: list[ChatCompletionMessageParam]
    response_format: ResponseFormatJSONObject
    stream: Literal[False]


OWN_FIELDS = RequestFields.__required_keys__


class PhotoReader(Protocol):
    def ask_about_photo(self, instructions: str, photo_url: str) -> str: ...


class LanguageModel(Protocol):
    service: str
    model: str

    def ask_about_text(self, instructions: str, text: str) -> str: ...


class WrongAnswer(Exception):
    pass


class LanguageModelUnavailable(Exception):
    pass


class LanguageModelRefused(Exception):
    pass


def describe_answer(schema: dict[str, Any]) -> str:
    return f"Answer with one JSON object that follows this JSON schema:\n{json.dumps(schema)}"


def find_answer[Answer](read: Callable[[str], Answer], text: str) -> Answer | None:
    try:
        return read(text)
    except ValidationError, WrongAnswer:
        return None


def ask_for_answer[Answer](
    ask: Callable[[], str], read: Callable[[str], Answer], error: type[AppError]
) -> Answer:
    for _ in range(ATTEMPTS):
        answer = find_answer(read, ask())

        if answer is not None:
            return answer

    raise error


class OpenAiLanguageModel:
    def __init__(
        self,
        address: str,
        key: str,
        model: str,
        extra_fields: dict[str, Any] | None = None,
        http_client: httpx2.Client | None = None,
    ) -> None:
        self.service = httpx2.URL(address).host
        self.model = model
        self.extra_fields = extra_fields
        self.client = OpenAI(
            base_url=address,
            api_key=key,
            timeout=TIMEOUT_SECONDS,
            max_retries=0,
            http_client=http_client,
        )

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        return self.ask(instructions, [{"type": "image_url", "image_url": {"url": photo_url}}])

    def ask_about_text(self, instructions: str, text: str) -> str:
        return self.ask(instructions, text)

    def ask(self, instructions: str, content: str | list[ChatCompletionContentPartParam]) -> str:
        fields: RequestFields = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": instructions},
                {"role": "user", "content": content},
            ],
            "response_format": {"type": "json_object"},
            "stream": False,
        }

        try:
            response = self.client.chat.completions.create(**fields, extra_body=self.extra_fields)
        except APIConnectionError, InternalServerError, RateLimitError:
            raise LanguageModelUnavailable from None
        except APIError:
            raise LanguageModelRefused from None

        return response.choices[0].message.content or ""
