import json
from collections.abc import Callable
from io import BytesIO

import sqlalchemy as sa
from PIL import Image
from sqlalchemy.orm import Session

from app.admin.models import AuditEntry
from app.clients.language_model.service import Question
from app.clients.music.service import MusicAccount
from app.core.database import engine

type Answer = str | BaseException


def find_actions() -> list[tuple[str, str, str]]:
    with Session(engine) as session:
        entries = session.scalars(sa.select(AuditEntry).order_by(AuditEntry.id))

        return [(entry.admin, entry.action.value, entry.target) for entry in entries]


def give(answer: Answer) -> str:
    if isinstance(answer, BaseException):
        raise answer

    return answer


def name_colour(photo: bytes) -> str:
    with Image.open(BytesIO(photo)) as picture:
        colour = picture.convert("RGB").getpixel((100, 100))

    assert isinstance(colour, tuple)

    return ["red", "green", "blue"][colour.index(max(colour))]


class SamplePhotoReader:
    service = "example"
    model = "photos-1"

    def __init__(self, describe: Callable[[str], str]) -> None:
        self.describe = describe

    def ask_about_photo(self, question: Question, photo: bytes) -> str:
        assert question.answer_schema["required"] == ["answer"]

        return self.describe(name_colour(photo))


class SampleLanguageModel:
    service = "example"
    model = "words-1"

    def __init__(self, answer: Answer) -> None:
        self.answer = answer

    def ask_about_text(self, question: Question, text: str) -> str:
        assert question.answer_schema["required"] == ["answer"]
        assert text == "17 + 25"

        return give(self.answer)


class SampleMusicAccountReader:
    def __init__(self, answer: MusicAccount | BaseException) -> None:
        self.answer = answer

    def read_account(self) -> MusicAccount:
        if isinstance(self.answer, BaseException):
            raise self.answer

        return self.answer


def answer_with(words: str) -> str:
    return json.dumps({"answer": words})
