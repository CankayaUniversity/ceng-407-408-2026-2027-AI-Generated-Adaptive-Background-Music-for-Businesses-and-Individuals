import asyncio
import base64
import json
from typing import Any, Literal, TypedDict

import httpx2
from anthropic import (
    APIConnectionError,
    APIError,
    AsyncAnthropic,
    DefaultAsyncHttpxClient,
    InternalServerError,
    RateLimitError,
    transform_schema,
)
from anthropic.types import ImageBlockParam, MessageParam, OutputConfigParam, TextBlockParam
from pydantic import BaseModel, JsonValue, ValidationError

from app.clients.language_model.service import (
    ChosenModel,
    FromAttributes,
    LanguageModelRefused,
    LanguageModelUnavailable,
    Pace,
    Question,
)

ADDRESS = "https://api.anthropic.com"
MOST_TOKENS = 16_000
EFFORT: Literal["medium"] = "medium"
COMPLETE = "end_turn"


class RequestFields(TypedDict):
    model: str
    max_tokens: int
    system: str
    messages: list[MessageParam]
    output_config: OutputConfigParam
    stream: Literal[False]


OWN_FIELDS = RequestFields.__required_keys__


class ClaudeBlock(FromAttributes):
    text: str | None = None


class ClaudeMessage(FromAttributes):
    stop_reason: str | None
    content: list[ClaudeBlock]


class AnswerInAnObject(BaseModel):
    answer: JsonValue


def put_in_an_object(answer_schema: dict[str, Any]) -> dict[str, Any]:
    answer = {name: value for name, value in answer_schema.items() if name != "$defs"}

    return transform_schema(
        {
            "$defs": answer_schema.get("$defs", {}),
            "type": "object",
            "properties": {"answer": answer},
            "required": ["answer"],
        }
    )


def take_out_of_the_object(text: str) -> str:
    try:
        return json.dumps(AnswerInAnObject.model_validate_json(text).answer)
    except ValidationError:
        return ""


def read_message(response: object) -> str:
    try:
        message = ClaudeMessage.model_validate(response)
    except ValidationError:
        raise LanguageModelRefused from None

    texts = [block.text for block in message.content if block.text is not None]

    if message.stop_reason != COMPLETE or not texts:
        return ""

    return take_out_of_the_object(texts[-1])


class ClaudeModel:
    service = httpx2.URL(ADDRESS).host

    def __init__(
        self,
        chosen: ChosenModel,
        pace: Pace,
        transport: httpx2.AsyncBaseTransport | None = None,
    ) -> None:
        self.model = chosen.name
        self.chosen = chosen
        self.pace = pace
        self.transport = transport

    def ask_about_photo(self, question: Question, photo: bytes) -> str:
        picture: ImageBlockParam = {
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": "image/jpeg",
                "data": base64.b64encode(photo).decode("ascii"),
            },
        }

        return self.ask(question, picture)

    def ask_about_text(self, question: Question, text: str) -> str:
        return self.ask(question, {"type": "text", "text": text})

    async def send(self, fields: RequestFields) -> object:
        client = AsyncAnthropic(
            base_url=ADDRESS,
            api_key=self.chosen.key.get_secret_value(),
            timeout=self.pace.seconds,
            max_retries=0,
            open_telemetry=False,
            http_client=DefaultAsyncHttpxClient(transport=self.transport),
        )

        async with client, asyncio.timeout(self.pace.seconds):
            return await client.messages.create(**fields, extra_body=self.chosen.extra_fields)

    def ask(self, question: Question, content: ImageBlockParam | TextBlockParam) -> str:
        fields: RequestFields = {
            "model": self.model,
            "max_tokens": MOST_TOKENS,
            "system": question.instructions,
            "messages": [{"role": "user", "content": [content]}],
            "output_config": {
                "effort": EFFORT,
                "format": {
                    "type": "json_schema",
                    "schema": put_in_an_object(question.answer_schema),
                },
            },
            "stream": False,
        }

        try:
            response = asyncio.run(self.send(fields))
        except TimeoutError, APIConnectionError, InternalServerError, RateLimitError:
            raise LanguageModelUnavailable from None
        except APIError, json.JSONDecodeError, UnicodeDecodeError:
            raise LanguageModelRefused from None

        return read_message(response)
