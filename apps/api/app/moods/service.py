from collections.abc import Sequence
from datetime import timedelta
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.clients.language_model.service import LanguageModel, PhotoReader
from app.core.database import Connect
from app.core.errors import AppError, NotFound
from app.core.limits import Limit, count_attempt
from app.core.pages import Page, read_page
from app.moods.automatic import RoomActivity, add_result
from app.moods.models import RoomMood
from app.moods.photo import write_jpeg
from app.moods.questions import RecordedPhotoReader, RecordedWordsReader
from app.moods.reading import find_mood_of_photo, find_mood_of_words
from app.moods.schemas import Mood, MoodSource, MoodWords, Reading, SavedMood
from app.users.models import User
from app.users.service import lock_person

PHOTOS_OF_A_PERSON = Limit(name="mood_photo", attempts=4, period=timedelta(minutes=1))
WORDS_OF_A_PERSON = Limit(name="mood_words", attempts=10, period=timedelta(minutes=1))


class PhotoNotAllowed(AppError):
    status = HTTPStatus.FORBIDDEN
    code = "photo_not_allowed"


def prepare_reader[Reader](
    session: Session, user: User, limit: Limit, connect: Connect[Reader]
) -> Reader:
    reader = connect(session)

    session.close()

    count_attempt(limit, str(user.public_id))

    return reader


def prepare_photo_reader(
    session: Session, user: User, connect: Connect[PhotoReader]
) -> PhotoReader:
    if not lock_person(session, user.id).allows_photos:
        raise PhotoNotAllowed

    return prepare_reader(session, user, PHOTOS_OF_A_PERSON, connect)


def save_mood(session: Session, user: User, source: MoodSource, mood: Mood) -> SavedMood:
    saved = RoomMood(user_id=user.id, source=source, **mood.model_dump())

    session.add(saved)
    session.commit()

    return show_mood(saved)


def read_room(
    session: Session,
    user: User,
    photo_reader: PhotoReader,
    photo: bytes,
    room: RoomActivity | None,
) -> Reading:
    mood = find_mood_of_photo(
        RecordedPhotoReader(photo_reader, user), write_jpeg(photo), user.language
    )
    new_room = add_result(room, mood.activity) if room else RoomActivity(mood.activity)

    has_new_level = room is None or new_room.level != room.level
    saved_id = save_mood(session, user, MoodSource.PHOTO, mood).id if has_new_level else None

    return Reading(
        **mood.model_dump(),
        saved_id=saved_id,
        level=new_room.level,
        new_results=list(new_room.new_results),
    )


def read_words(
    session: Session, user: User, connect: Connect[LanguageModel], words: MoodWords
) -> SavedMood:
    language_model = prepare_reader(session, user, WORDS_OF_A_PERSON, connect)

    mood = find_mood_of_words(RecordedWordsReader(language_model, user), words, user.language)

    return save_mood(session, user, MoodSource.WORDS, mood)


def show_mood(mood: RoomMood) -> SavedMood:
    return SavedMood(
        id=mood.public_id,
        source=mood.source,
        place=mood.place,
        name=mood.name,
        summary=mood.summary,
        tags=mood.tags,
        activity=mood.activity,
        valence=mood.valence,
        texture=mood.texture,
        energy=mood.energy,
        created_at=mood.created_at,
    )


def show_moods(moods: Sequence[RoomMood]) -> list[SavedMood]:
    return [show_mood(mood) for mood in moods]


def select_own_moods(user: User) -> sa.Select[RoomMood]:
    return sa.select(RoomMood).where(RoomMood.user_id == user.id)


def find_moods(session: Session, user: User, cursor: str | None) -> Page[SavedMood]:
    newest_first = (RoomMood.created_at, RoomMood.id)

    return read_page(session, select_own_moods(user), newest_first, cursor, show_moods)


def find_mood(session: Session, user: User, public_id: UUID) -> SavedMood:
    mood = session.scalar(select_own_moods(user).where(RoomMood.public_id == public_id))

    if mood is None:
        raise NotFound

    return show_mood(mood)


def find_last_mood(session: Session, user: User) -> SavedMood | None:
    newest_first = (RoomMood.created_at.desc(), RoomMood.id.desc())
    mood = session.scalar(select_own_moods(user).order_by(*newest_first).limit(1))

    return None if mood is None else show_mood(mood)


def remove_mood(session: Session, user: User, public_id: UUID) -> None:
    removed_id = session.scalar(
        sa.delete(RoomMood)
        .where(RoomMood.user_id == user.id, RoomMood.public_id == public_id)
        .returning(RoomMood.id)
    )

    if removed_id is None:
        raise NotFound

    session.commit()
