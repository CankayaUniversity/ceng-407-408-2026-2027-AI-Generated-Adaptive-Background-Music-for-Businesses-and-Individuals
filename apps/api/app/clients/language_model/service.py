from collections.abc import Callable
from dataclasses import dataclass
from itertools import islice
from typing import Any, Literal, Protocol

from pydantic import BaseModel, ConfigDict, SecretStr, ValidationError

from app.core.errors import AppError

ATTEMPTS = 2
PROBLEMS_IN_A_REASON = 5


@dataclass(frozen=True)
class Pace:
    seconds: float
    effort: Literal["low", "medium"]


WHILE_A_PERSON_WAITS = Pace(seconds=12, effort="low")
FOR_A_PLAN = Pace(seconds=60, effort="medium")


@dataclass(frozen=True)
class ChosenModel:
    name: str
    key: SecretStr
    extra_fields: dict[str, Any]


@dataclass(frozen=True)
class Question:
    instructions: str
    answer_schema: dict[str, Any]


class PhotoReader(Protocol):
    service: str
    model: str

    def ask_about_photo(self, question: Question, photo: bytes) -> str: ...


class LanguageModel(Protocol):
    service: str
    model: str

    def ask_about_text(self, question: Question, text: str) -> str: ...


class FromAttributes(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class WrongAnswer(Exception):
    pass


class LanguageModelUnavailable(Exception):
    pass


class LanguageModelRefused(Exception):
    pass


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
