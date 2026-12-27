from http import HTTPStatus
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from fastapi.concurrency import run_in_threadpool

from app.admin.providers import connect_language_model, connect_photo_reader
from app.auth.access import SignedIn
from app.clients.language_model.service import LanguageModel, PhotoReader
from app.core.database import Connect, DatabaseSession
from app.core.pages import Cursor, Page
from app.core.photo import MAX_PHOTO_BYTES, read_photo
from app.moods.automatic import RESULTS_FOR_A_CHANGE, RoomActivity
from app.moods.schemas import Activity, MoodWords, Reading, SavedMood
from app.moods.service import (
    find_mood,
    find_moods,
    prepare_photo_reader,
    read_room,
    read_words,
    remove_mood,
)

router = APIRouter(prefix="/api/moods")


def choose_photo_reader() -> Connect[PhotoReader]:
    return connect_photo_reader


def choose_language_model() -> Connect[LanguageModel]:
    return connect_language_model


def find_room(
    level: Activity | None = None,
    new_results: Annotated[
        list[Activity] | None, Query(max_length=RESULTS_FOR_A_CHANGE - 1)
    ] = None,
) -> RoomActivity | None:
    return RoomActivity(level, tuple(new_results or ())) if level else None


@router.post("/analysis", max_body_size=MAX_PHOTO_BYTES)
async def analyze_room(
    user: SignedIn,
    session: DatabaseSession,
    connect: Annotated[Connect[PhotoReader], Depends(choose_photo_reader)],
    room: Annotated[RoomActivity | None, Depends(find_room)],
    request: Request,
) -> Reading:
    photo_reader = await run_in_threadpool(prepare_photo_reader, session, user, connect)
    photo = await read_photo(request)

    return await run_in_threadpool(read_room, session, user, photo_reader, photo, room)


@router.post("/words", status_code=HTTPStatus.CREATED)
def read_mood_words(
    user: SignedIn,
    session: DatabaseSession,
    connect: Annotated[Connect[LanguageModel], Depends(choose_language_model)],
    body: MoodWords,
) -> SavedMood:
    return read_words(session, user, connect, body)


@router.get("")
def list_moods(user: SignedIn, session: DatabaseSession, cursor: Cursor = None) -> Page[SavedMood]:
    return find_moods(session, user, cursor)


@router.get("/{mood_id}")
def read_mood(user: SignedIn, session: DatabaseSession, mood_id: UUID) -> SavedMood:
    return find_mood(session, user, mood_id)


@router.delete("/{mood_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_mood(user: SignedIn, session: DatabaseSession, mood_id: UUID) -> None:
    remove_mood(session, user, mood_id)
