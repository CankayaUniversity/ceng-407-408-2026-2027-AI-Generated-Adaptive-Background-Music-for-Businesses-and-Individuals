from collections.abc import Callable

import httpx2
from pydantic import SecretStr

from app.clients.language_model.claude import ClaudeModel
from app.clients.language_model.openai_format import OpenAiFormatModel
from app.clients.language_model.service import (
    WHILE_A_PERSON_WAITS,
    ChosenModel,
    Pace,
    Question,
)

KEY = "example-key-1234"
QUESTION = Question("Plan a song", {"type": "object", "properties": {}})

type Answer = Callable[[httpx2.Request], httpx2.Response]


def choose(**extra_fields: object) -> ChosenModel:
    return ChosenModel("m", SecretStr(KEY), extra_fields)


def connect_openai_format(
    answer: Answer, pace: Pace = WHILE_A_PERSON_WAITS, **extra_fields: object
) -> OpenAiFormatModel:
    transport = httpx2.MockTransport(answer)

    return OpenAiFormatModel("http://model.test/v1", choose(**extra_fields), pace, transport)


def connect_claude(
    answer: Answer, pace: Pace = WHILE_A_PERSON_WAITS, **extra_fields: object
) -> ClaudeModel:
    return ClaudeModel(choose(**extra_fields), pace, httpx2.MockTransport(answer))
