from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from app.clients.language_model import LanguageModel
from app.core.language import find_language
from app.moods.photo import MAX_PHOTO_BYTES, PhotoTooLargeError
from app.moods.schemas import Mood
from app.moods.service import read_room


async def read_photo(request: Request) -> bytes:
    photo = bytearray()

    async for part in request.stream():
        photo += part

        if len(photo) > MAX_PHOTO_BYTES:
            raise PhotoTooLargeError

    return bytes(photo)


def create_mood_router(
    access: Callable[..., None], find_language_model: Callable[[], LanguageModel]
) -> APIRouter:
    router = APIRouter(prefix="/api/moods", dependencies=[Depends(access)])

    @router.post("/analysis")
    def analyze_room(
        request: Request,
        photo: Annotated[bytes, Depends(read_photo)],
        language_model: Annotated[LanguageModel, Depends(find_language_model)],
    ) -> Mood:
        return read_room(language_model, photo, find_language(request))

    return router
