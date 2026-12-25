from enum import Enum
from pathlib import Path
from typing import NotRequired, TypedDict

from fastapi import Request
from pydantic import ConfigDict, TypeAdapter, with_config

LOCALES_FOLDER = Path(__file__).parents[1] / "locales"


class Language(Enum):
    TURKISH = "tr"
    ENGLISH = "en"

    @property
    def english_name(self) -> str:
        return self.name.capitalize()


@with_config(ConfigDict(extra="forbid"))
class EmailText(TypedDict):
    subject: str
    paragraphs: list[str]
    button: NotRequired[str]


@with_config(ConfigDict(extra="forbid"))
class Texts(TypedDict):
    errors: dict[str, str]
    emails: dict[str, EmailText]
    genres: dict[str, str]
    songs: dict[str, str]


def read_texts(language: Language) -> Texts:
    content = (LOCALES_FOLDER / f"{language.value}.json").read_bytes()

    return TypeAdapter(Texts).validate_json(content)


TEXTS = {language: read_texts(language) for language in Language}


def find_language(request: Request) -> Language:
    chosen = request.cookies.get("language")

    return next((language for language in Language if language.value == chosen), Language.TURKISH)
