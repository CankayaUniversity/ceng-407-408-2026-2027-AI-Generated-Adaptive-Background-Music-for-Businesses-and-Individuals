import json
from collections.abc import Iterator
from typing import Any

import httpx2
import pytest
from pydantic import JsonValue

from app.admin.connection import ShortAnswer
from app.clients.language_model.claude import OWN_FIELDS, ClaudeModel
from app.clients.language_model.service import FOR_A_PLAN, WHILE_A_PERSON_WAITS, Pace, Question
from app.moods.reading import WORDS_ANSWER
from app.moods.schemas import Mood
from app.songs.planning import PLAN_ANSWER
from tests.clients.language_model.samples import KEY, QUESTION, connect_claude

ANSWER = {"result": "plan", "title": "Yağmur"}
COMPLETE: list[JsonValue] = [{"type": "text", "text": json.dumps({"answer": ANSWER})}]
THINKING: JsonValue = {"type": "thinking", "thinking": "", "signature": "s"}

FORBIDDEN_KEYWORDS = {
    "default",
    "discriminator",
    "exclusiveMaximum",
    "exclusiveMinimum",
    "maximum",
    "maxItems",
    "maxLength",
    "minimum",
    "minLength",
    "oneOf",
    "pattern",
    "uniqueItems",
}


def make_message(content: JsonValue, stop_reason: str = "end_turn") -> dict[str, JsonValue]:
    return {
        "id": "1",
        "type": "message",
        "role": "assistant",
        "model": "m",
        "content": content,
        "stop_reason": stop_reason,
        "stop_sequence": None,
        "usage": {"input_tokens": 1, "output_tokens": 1},
    }


def connect(sent: list[httpx2.Request], pace: Pace = WHILE_A_PERSON_WAITS) -> ClaudeModel:
    def answer(request: httpx2.Request) -> httpx2.Response:
        sent.append(request)

        return httpx2.Response(200, json=make_message([THINKING, *COMPLETE]))

    return connect_claude(answer, pace, service_tier="auto")


def ask(content: JsonValue, stop_reason: str = "end_turn") -> str:
    message = make_message(content, stop_reason)
    language_model = connect_claude(lambda _: httpx2.Response(200, json=message))

    return language_model.ask_about_text(QUESTION, "soft piano")


def test_a_text_is_sent_apart_from_the_instructions_and_the_form() -> None:
    sent: list[httpx2.Request] = []

    assert json.loads(connect(sent).ask_about_text(QUESTION, "soft piano")) == ANSWER

    assert len(sent) == 1
    assert sent[0].url == "https://api.anthropic.com/v1/messages"
    assert KEY in (sent[0].headers.get("X-Api-Key"), sent[0].headers.get("Authorization", "")[7:])
    assert json.loads(sent[0].content) == {
        "model": "m",
        "max_tokens": 16_000,
        "system": "Plan a song",
        "messages": [{"role": "user", "content": [{"type": "text", "text": "soft piano"}]}],
        "output_config": {
            "effort": "low",
            "format": {
                "type": "json_schema",
                "schema": {
                    "$defs": {},
                    "type": "object",
                    "properties": {
                        "answer": {
                            "type": "object",
                            "properties": {},
                            "additionalProperties": False,
                        }
                    },
                    "additionalProperties": False,
                    "required": ["answer"],
                },
            },
        },
        "stream": False,
        "service_tier": "auto",
    }


def test_a_photo_is_sent_as_a_picture() -> None:
    sent: list[httpx2.Request] = []

    connect(sent).ask_about_photo(QUESTION, b"photo")

    source = {"type": "base64", "media_type": "image/jpeg", "data": "cGhvdG8="}

    assert json.loads(sent[0].content)["messages"] == [
        {"role": "user", "content": [{"type": "image", "source": source}]}
    ]


def test_a_plan_gets_more_effort_than_a_direct_answer() -> None:
    sent: list[httpx2.Request] = []

    connect(sent, FOR_A_PLAN).ask_about_text(QUESTION, "soft piano")

    assert json.loads(sent[0].content)["output_config"]["effort"] == "medium"


def test_the_list_of_own_fields_is_what_the_request_has() -> None:
    sent: list[httpx2.Request] = []

    connect(sent).ask_about_text(QUESTION, "soft piano")

    assert json.loads(sent[0].content).keys() - {"service_tier"} == OWN_FIELDS


def test_the_company_behind_claude_is_the_service() -> None:
    assert connect([]).service == "api.anthropic.com"


@pytest.mark.parametrize(
    "stop_reason",
    [
        "max_tokens",
        "refusal",
        "schema_enforcement_failed",
        "model_context_window_exceeded",
        "a reason of the future",
    ],
)
def test_an_answer_that_is_not_complete_is_blank(stop_reason: str) -> None:
    assert ask(COMPLETE, stop_reason) == ""


@pytest.mark.parametrize(
    "content",
    [
        [],
        [THINKING],
        [{"type": "text", "text": ""}],
        [{"type": "text", "text": '{"answer": {"title'}],
        [{"type": "text", "text": json.dumps(ANSWER)}],
    ],
    ids=["nothing", "only thinking", "a blank text", "half an answer", "another form"],
)
def test_an_answer_in_a_wrong_form_is_blank(content: JsonValue) -> None:
    assert ask(content) == ""


def test_the_last_text_is_the_answer() -> None:
    assert json.loads(ask([{"type": "text", "text": "A first thought."}, *COMPLETE])) == ANSWER


def find_form(answer_schema: dict[str, Any]) -> dict[str, Any]:
    sent: list[httpx2.Request] = []

    connect(sent).ask_about_text(Question("Plan a song", answer_schema), "soft piano")

    form: dict[str, Any] = json.loads(sent[0].content)["output_config"]["format"]["schema"]

    return form


@pytest.mark.parametrize(
    "answer_schema",
    [WORDS_ANSWER.json_schema(), PLAN_ANSWER.json_schema()],
    ids=["words", "a plan"],
)
def test_each_kind_of_answer_begins_with_its_result(answer_schema: dict[str, Any]) -> None:
    form = find_form(answer_schema)
    names = [
        kind["$ref"].removeprefix("#/$defs/") for kind in form["properties"]["answer"]["anyOf"]
    ]

    assert [next(iter(form["$defs"][name]["properties"])) for name in names] == ["result"] * 2


def find_schemas(value: object) -> Iterator[dict[str, Any]]:
    if isinstance(value, dict):
        if {"type", "anyOf", "$ref", "enum", "const"} & value.keys():
            yield value

        for inner in value.values():
            yield from find_schemas(inner)

    if isinstance(value, list):
        for inner in value:
            yield from find_schemas(inner)


@pytest.mark.parametrize(
    "answer_schema",
    [
        Mood.model_json_schema(),
        WORDS_ANSWER.json_schema(),
        PLAN_ANSWER.json_schema(),
        ShortAnswer.model_json_schema(),
    ],
    ids=["a photo", "words", "a plan", "a test"],
)
def test_each_form_has_only_what_claude_accepts(answer_schema: dict[str, Any]) -> None:
    form = find_form(answer_schema)
    schemas = list(find_schemas(form))

    assert form["type"] == "object"
    assert [schema for schema in schemas if FORBIDDEN_KEYWORDS & schema.keys()] == []
    assert [
        schema
        for schema in schemas
        if schema.get("type") == "object" and schema["additionalProperties"] is not False
    ] == []
    assert [schema for schema in schemas if schema.get("minItems", 0) > 1] == []
