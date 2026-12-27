from collections.abc import Callable
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.clients.language_model.service import (
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
    PhotoReader,
    Question,
)
from app.core.database import engine
from app.songs.models import Work, WorkError, WorkKind
from app.songs.questions import find_question_error
from app.songs.work import end_work
from app.users.models import User


def save_ended_work(work: Work, error: WorkError | None) -> None:
    end_work(work, error)

    with Session(engine) as session, session.begin():
        session.add(work)


def ask_and_save_work(work: Work, ask: Callable[[], str]) -> str:
    work.started_at = datetime.now(UTC)

    try:
        answer = ask()
    except (LanguageModelUnavailable, LanguageModelRefused) as error:
        save_ended_work(work, find_question_error(error))
        raise

    save_ended_work(work, None)

    return answer


class RecordedPhotoReader:
    def __init__(self, photo_reader: PhotoReader, user: User) -> None:
        self.service = photo_reader.service
        self.model = photo_reader.model
        self.photo_reader = photo_reader
        self.user_id = user.id

    def ask_about_photo(self, question: Question, photo: bytes) -> str:
        return ask_and_save_work(
            Work(kind=WorkKind.PHOTO, service=self.service, model=self.model, user_id=self.user_id),
            lambda: self.photo_reader.ask_about_photo(question, photo),
        )


class RecordedWordsReader:
    def __init__(self, language_model: LanguageModel, user: User) -> None:
        self.service = language_model.service
        self.model = language_model.model
        self.language_model = language_model
        self.user_id = user.id

    def ask_about_text(self, question: Question, text: str) -> str:
        return ask_and_save_work(
            Work(kind=WorkKind.WORDS, service=self.service, model=self.model, user_id=self.user_id),
            lambda: self.language_model.ask_about_text(question, text),
        )
