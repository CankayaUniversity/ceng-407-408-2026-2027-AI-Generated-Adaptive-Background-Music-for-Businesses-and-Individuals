from typing import override

from fastapi import FastAPI
from fastapi.routing import APIRoute
from starlette.types import ASGIApp

from app.core.errors import ErrorAnswer, add_error_answers
from app.core.headers import SafeHeaders
from app.core.logs import RequestLog


def name_operation(route: APIRoute) -> str:
    return route.name


class Api(FastAPI):
    def __init__(self) -> None:
        super().__init__(
            openapi_url=None,
            redirect_slashes=False,
            responses={"default": {"model": ErrorAnswer}},
            generate_unique_id_function=name_operation,
        )

        add_error_answers(self)

    @override
    def build_middleware_stack(self) -> ASGIApp:
        return RequestLog(SafeHeaders(super().build_middleware_stack()))
