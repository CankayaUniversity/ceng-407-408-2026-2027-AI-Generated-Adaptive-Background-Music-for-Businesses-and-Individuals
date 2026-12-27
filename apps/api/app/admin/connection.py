import base64
import secrets
from collections.abc import Callable
from dataclasses import dataclass
from http import HTTPStatus
from io import BytesIO
from pathlib import Path
from time import perf_counter
from typing import Annotated

from PIL import Image
from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction, ProviderKind
from app.admin.providers import (
    connect_language_model,
    connect_music_account,
    connect_photo_reader,
)
from app.admin.schemas import ConnectionTest
from app.clients.language_model import (
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
    PhotoReader,
    describe_answer,
)
from app.clients.music.service import MusicAccountReader, MusicError, ServiceRefused
from app.core.database import Connect
from app.core.errors import AppError
from app.core.schemas import text
from app.users.models import User

QUESTIONS_FOLDER = Path(__file__).parent
CALCULATION = "17 + 25"
RESULT = "42"
COLOURS = {"red": (220, 20, 30), "green": (20, 150, 50), "blue": (20, 50, 220)}
PICTURE_SIZE = (256, 256)
LONGEST_SHOWN_ANSWER = 200


class ProviderUnreachable(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "provider_unreachable"


class ProviderRefused(AppError):
    status = HTTPStatus.BAD_GATEWAY
    code = "provider_refused"


class ShortAnswer(BaseModel):
    answer: Annotated[str, text(LONGEST_SHOWN_ANSWER)]


@dataclass(frozen=True)
class Connections:
    photo: Connect[PhotoReader] = connect_photo_reader
    text: Connect[LanguageModel] = connect_language_model
    music: Connect[MusicAccountReader] = connect_music_account


def find_connections() -> Connections:
    return Connections()


def write_question(name: str) -> str:
    question = (QUESTIONS_FOLDER / name).read_text(encoding="utf-8")

    return f"{question}\n{describe_answer(ShortAnswer.model_json_schema())}"


def make_picture(colour: str) -> str:
    picture = BytesIO()
    Image.new("RGB", PICTURE_SIZE, COLOURS[colour]).save(picture, format="PNG")

    return f"data:image/png;base64,{base64.b64encode(picture.getvalue()).decode('ascii')}"


def check_answer(raw_answer: str, expected: str) -> tuple[bool, str]:
    try:
        found = ShortAnswer.model_validate_json(raw_answer)
    except ValidationError:
        return False, raw_answer[:LONGEST_SHOWN_ANSWER]

    return expected in found.answer.lower(), found.answer


def ask_photo_reader(photo_reader: PhotoReader) -> tuple[bool, str]:
    colour = secrets.choice(list(COLOURS))
    question = write_question("photo_question.txt")

    return check_answer(photo_reader.ask_about_photo(question, make_picture(colour)), colour)


def ask_language_model(language_model: LanguageModel) -> tuple[bool, str]:
    question = write_question("text_question.txt")

    return check_answer(language_model.ask_about_text(question, CALCULATION), RESULT)


def ask_music_service(account_reader: MusicAccountReader) -> tuple[bool, str]:
    account = account_reader.read_account()

    return account.can_make_songs, account.plan


def prepare_question(
    session: Session, connections: Connections, kind: ProviderKind
) -> Callable[[], tuple[bool, str]]:
    match kind:
        case ProviderKind.PHOTO:
            photo_reader = connections.photo(session)

            return lambda: ask_photo_reader(photo_reader)
        case ProviderKind.TEXT:
            language_model = connections.text(session)

            return lambda: ask_language_model(language_model)
        case ProviderKind.MUSIC:
            account_reader = connections.music(session)

            return lambda: ask_music_service(account_reader)


def check_connection(
    session: Session, admin: User, connections: Connections, kind: ProviderKind
) -> ConnectionTest:
    ask = prepare_question(session, connections, kind)

    record_action(session, admin, AuditAction.TEST_PROVIDER, kind)
    session.commit()

    started = perf_counter()

    try:
        works, answer = ask()
    except LanguageModelRefused, ServiceRefused:
        raise ProviderRefused from None
    except LanguageModelUnavailable, MusicError:
        raise ProviderUnreachable from None

    return ConnectionTest(works=works, seconds=round(perf_counter() - started, 2), answer=answer)
