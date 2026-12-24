from collections.abc import Mapping
from http import HTTPStatus
from typing import ClassVar

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from app.core.language import TEXTS, Language, find_language


class AppError(Exception):
    status: ClassVar[HTTPStatus]
    code: ClassVar[str]

    def __init__(self, headers: Mapping[str, str] | None = None) -> None:
        super().__init__()

        self.headers = headers


class NotFound(AppError):
    status = HTTPStatus.NOT_FOUND
    code = "not_found"


class WrongInput(AppError):
    status = HTTPStatus.UNPROCESSABLE_CONTENT
    code = "wrong_input"


class Unexpected(AppError):
    status = HTTPStatus.INTERNAL_SERVER_ERROR
    code = "unexpected"


class ErrorAnswer(BaseModel):
    code: str
    message: str


def make_error_answer(error: type[AppError], language: Language) -> ErrorAnswer:
    return ErrorAnswer(code=error.code, message=TEXTS[language]["errors"][error.code])


def answer_app_error(request: Request, error: AppError) -> JSONResponse:
    answer = make_error_answer(type(error), find_language(request))

    return JSONResponse(answer.model_dump(), status_code=error.status, headers=error.headers)


def answer_http_error(request: Request, error: HTTPException) -> JSONResponse:
    match error.status_code:
        case HTTPStatus.NOT_FOUND | HTTPStatus.METHOD_NOT_ALLOWED:
            return answer_app_error(request, NotFound())
        case HTTPStatus.BAD_REQUEST:
            return answer_app_error(request, WrongInput())
        case _:
            raise error


def answer_wrong_input(request: Request, _error: RequestValidationError) -> JSONResponse:
    return answer_app_error(request, WrongInput())


def answer_unexpected(request: Request, _error: Exception) -> JSONResponse:
    return answer_app_error(request, Unexpected())


def add_error_answers(api: FastAPI) -> None:
    api.exception_handler(AppError)(answer_app_error)
    api.exception_handler(HTTPException)(answer_http_error)
    api.exception_handler(RequestValidationError)(answer_wrong_input)
    api.exception_handler(Exception)(answer_unexpected)
