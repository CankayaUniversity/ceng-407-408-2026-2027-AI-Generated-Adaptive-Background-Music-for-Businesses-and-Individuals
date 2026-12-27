from collections.abc import Callable

from sqlalchemy.orm import Session

from app.clients.language_model.service import (
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
    Question,
)
from app.core.database import engine
from app.songs.models import Work, WorkError, WorkKind
from app.songs.work import end_work

type StartWork = Callable[[Work], int]


type QuestionError = LanguageModelUnavailable | LanguageModelRefused


def find_question_error(error: QuestionError) -> WorkError:
    match error:
        case LanguageModelUnavailable():
            return WorkError.UNREACHABLE
        case LanguageModelRefused():
            return WorkError.REFUSED


def end_question(work_id: int, error: WorkError | None) -> None:
    with Session(engine) as session, session.begin():
        end_work(session.get_one(Work, work_id), error)


class RecordedLanguageModel:
    def __init__(self, language_model: LanguageModel, start_work: StartWork) -> None:
        self.service = language_model.service
        self.model = language_model.model
        self.language_model = language_model
        self.start_work = start_work

    def ask_about_text(self, question: Question, text: str) -> str:
        work_id = self.start_work(
            Work(kind=WorkKind.PLAN, service=self.service, model=self.model),
        )

        try:
            answer = self.language_model.ask_about_text(question, text)
        except (LanguageModelUnavailable, LanguageModelRefused) as error:
            end_question(work_id, find_question_error(error))
            raise

        end_question(work_id, None)

        return answer
