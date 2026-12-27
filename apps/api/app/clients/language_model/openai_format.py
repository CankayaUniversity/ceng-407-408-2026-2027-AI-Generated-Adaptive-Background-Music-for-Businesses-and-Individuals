import asyncio
import base64
import json
from typing import Annotated, Literal, TypedDict

import httpx2
from openai import (
    APIConnectionError,
    APIError,
    AsyncOpenAI,
    DefaultAsyncHttpxClient,
    InternalServerError,
    RateLimitError,
)
from openai.types.chat import ChatCompletionContentPartParam, ChatCompletionMessageParam
from openai.types.shared_params import ResponseFormatJSONObject
from pydantic import Field, ValidationError

from app.clients.language_model.service import (
    ChosenModel,
    FromAttributes,
    LanguageModelRefused,
    LanguageModelUnavailable,
    Pace,
    Question,
)


class RequestFields(TypedDict):
    model: str
    messages: list[ChatCompletionMessageParam]
    response_format: ResponseFormatJSONObject
    stream: Literal[False]


OWN_FIELDS = RequestFields.__required_keys__


class ChatMessage(FromAttributes):
    content: str | None


class ChatChoice(FromAttributes):
    message: ChatMessage


class ChatAnswer(FromAttributes):
    choices: Annotated[list[ChatChoice], Field(min_length=1)]


def write_instructions(question: Question) -> str:
    return (
        f"{question.instructions}\n"
        "Answer with one JSON object that follows this JSON schema:\n"
        f"{json.dumps(question.answer_schema)}"
    )


def read_chat_answer(response: object) -> str:
    try:
        answer = ChatAnswer.model_validate(response)
    except ValidationError:
        raise LanguageModelRefused from None

    return answer.choices[0].message.content or ""


class OpenAiFormatModel:
    def __init__(
        self,
        address: str,
        chosen: ChosenModel,
        pace: Pace,
        transport: httpx2.AsyncBaseTransport | None = None,
    ) -> None:
        self.service = httpx2.URL(address).host
        self.model = chosen.name
        self.address = address
        self.chosen = chosen
        self.pace = pace
        self.transport = transport

    def ask_about_photo(self, question: Question, photo: bytes) -> str:
        photo_url = f"data:image/jpeg;base64,{base64.b64encode(photo).decode('ascii')}"

        return self.ask(question, [{"type": "image_url", "image_url": {"url": photo_url}}])

    def ask_about_text(self, question: Question, text: str) -> str:
        return self.ask(question, text)

    async def send(self, fields: RequestFields) -> object:
        client = AsyncOpenAI(
            base_url=self.address,
            api_key=self.chosen.key.get_secret_value(),
            timeout=self.pace.seconds,
            max_retries=0,
            http_client=DefaultAsyncHttpxClient(transport=self.transport),
        )

        async with client, asyncio.timeout(self.pace.seconds):
            return await client.chat.completions.create(
                **fields, extra_body=self.chosen.extra_fields
            )

    def ask(self, question: Question, content: str | list[ChatCompletionContentPartParam]) -> str:
        fields: RequestFields = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": write_instructions(question)},
                {"role": "user", "content": content},
            ],
            "response_format": {"type": "json_object"},
            "stream": False,
        }

        try:
            response = asyncio.run(self.send(fields))
        except TimeoutError, APIConnectionError, InternalServerError, RateLimitError:
            raise LanguageModelUnavailable from None
        except APIError, json.JSONDecodeError, UnicodeDecodeError:
            raise LanguageModelRefused from None

        return read_chat_answer(response)
