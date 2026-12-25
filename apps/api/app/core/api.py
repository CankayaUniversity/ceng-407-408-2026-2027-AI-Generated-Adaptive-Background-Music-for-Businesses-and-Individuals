from typing import override

from fastapi import FastAPI
from fastapi.routing import APIRoute
from starlette.types import ASGIApp

from app.core.body import MOST_BODY_BYTES, OwnAnswerToLargeBodies
from app.core.errors import ErrorAnswer, add_error_answers
from app.core.headers import SafeHeaders
from app.core.logs import RequestLog
from app.core.origin import OwnPagesOnly


def name_operation(route: APIRoute) -> str:
    return route.name


class Api(FastAPI):
    def __init__(self) -> None:
        super().__init__(
            openapi_url=None,
            redirect_slashes=False,
            responses={"default": {"model": ErrorAnswer}},
            generate_unique_id_function=name_operation,
            max_body_size=MOST_BODY_BYTES,
        )

        add_error_answers(self)

    @override
    def build_middleware_stack(self) -> ASGIApp:
        answers = OwnAnswerToLargeBodies(super().build_middleware_stack())

        return RequestLog(SafeHeaders(OwnPagesOnly(answers)))
