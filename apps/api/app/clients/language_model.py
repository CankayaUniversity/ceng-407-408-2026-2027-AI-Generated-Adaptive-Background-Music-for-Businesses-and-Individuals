import asyncio
import json
from collections.abc import Callable
from itertools import islice
from typing import Annotated, Any, Literal, Protocol, TypedDict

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
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.core.errors import AppError

ATTEMPTS = 2
PROBLEMS_IN_A_REASON = 5


class RequestFields(TypedDict):
    model: str
    messages: list[ChatCompletionMessageParam]
    response_format: ResponseFormatJSONObject
    stream: Literal[False]


OWN_FIELDS = RequestFields.__required_keys__


class FromAttributes(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ChatMessage(FromAttributes):
    content: str | None


class ChatChoice(FromAttributes):
    message: ChatMessage


class ChatAnswer(FromAttributes):
    choices: Annotated[list[ChatChoice], Field(min_length=1)]


class PhotoReader(Protocol):
    service: str
    model: str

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


def read_chat_answer(response: object) -> str:
    try:
        answer = ChatAnswer.model_validate(response)
    except ValidationError:
        raise LanguageModelRefused from None

    return answer.choices[0].message.content or ""


def describe_problem(error: ValidationError | WrongAnswer) -> str:
    if isinstance(error, WrongAnswer):
        return str(error)

    problems = error.errors(include_url=False, include_context=False, include_input=False)

    return "; ".join(
        f"{'.'.join(map(str, problem['loc']))}: {problem['msg']}"
        for problem in islice(problems, PROBLEMS_IN_A_REASON)
    )


def ask_for_answer[Answer](
    ask: Callable[[str | None], str], read: Callable[[str], Answer], error: type[AppError]
) -> Answer:
    problem = None

    for _ in range(ATTEMPTS):
        text = ask(problem)

        try:
            return read(text)
        except (ValidationError, WrongAnswer) as wrong:
            problem = describe_problem(wrong)

    raise error


class OpenAiLanguageModel:
    timeout_seconds = 12

    def __init__(
        self,
        address: str,
        key: str,
        model: str,
        extra_fields: dict[str, Any] | None = None,
        transport: httpx2.AsyncBaseTransport | None = None,
    ) -> None:
        self.service = httpx2.URL(address).host
        self.address = address
        self.key = key
        self.model = model
        self.extra_fields = extra_fields
        self.transport = transport

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        return self.ask(instructions, [{"type": "image_url", "image_url": {"url": photo_url}}])

    def ask_about_text(self, instructions: str, text: str) -> str:
        return self.ask(instructions, text)

    async def send(self, fields: RequestFields) -> object:
        client = AsyncOpenAI(
            base_url=self.address,
            api_key=self.key,
            timeout=self.timeout_seconds,
            max_retries=0,
            http_client=DefaultAsyncHttpxClient(transport=self.transport),
        )

        async with client, asyncio.timeout(self.timeout_seconds):
            return await client.chat.completions.create(**fields, extra_body=self.extra_fields)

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
            response = asyncio.run(self.send(fields))
        except TimeoutError, APIConnectionError, InternalServerError, RateLimitError:
            raise LanguageModelUnavailable from None
        except APIError, json.JSONDecodeError, UnicodeDecodeError:
            raise LanguageModelRefused from None

        return read_chat_answer(response)


class OpenAiSongPlanner(OpenAiLanguageModel):
    timeout_seconds = 60
