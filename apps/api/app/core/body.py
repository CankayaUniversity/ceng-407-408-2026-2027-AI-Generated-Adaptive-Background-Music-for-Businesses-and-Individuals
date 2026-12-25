from fastapi import Request
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.errors import TooLarge, answer_app_error

MOST_BODY_BYTES = 64 * 1024


class OwnAnswerToLargeBodies:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        is_too_large = False

        async def send_or_replace(message: Message) -> None:
            nonlocal is_too_large

            if message["type"] == "http.response.start" and message["status"] == TooLarge.status:
                is_too_large = True

                await answer_app_error(Request(scope), TooLarge())(scope, receive, send)
            elif not is_too_large:
                await send(message)

        await self.app(scope, receive, send_or_replace)
