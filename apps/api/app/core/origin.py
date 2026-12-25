from http import HTTPMethod, HTTPStatus

from fastapi import Request
from starlette.datastructures import Headers
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core.errors import AppError, answer_app_error

METHODS_THAT_ONLY_READ = {HTTPMethod.GET, HTTPMethod.HEAD, HTTPMethod.OPTIONS}
SITES_OF_THE_USER = {"none", "same-origin"}


class OtherOrigin(AppError):
    status = HTTPStatus.FORBIDDEN
    code = "other_origin"


def comes_from_another_origin(headers: Headers) -> bool:
    site = headers.get("sec-fetch-site")
    origin = headers.get("origin")

    if site is not None:
        return site not in SITES_OF_THE_USER

    if origin is None:
        return False

    return origin.partition("://")[2] != headers.get("host")


class OwnPagesOnly:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if (
            scope["type"] == "http"
            and scope["method"] not in METHODS_THAT_ONLY_READ
            and comes_from_another_origin(Headers(scope=scope))
        ):
            answer = answer_app_error(Request(scope), OtherOrigin())

            await answer(scope, receive, send)
        else:
            await self.app(scope, receive, send)
