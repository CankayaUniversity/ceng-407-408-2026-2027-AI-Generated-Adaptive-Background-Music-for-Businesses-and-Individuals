from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.admin.service import ServiceNotReady
from app.core.errors import ErrorAnswer, make_error_answer
from app.core.language import Language
from app.songs.line import find_place_in_line, find_usual_seconds
from app.songs.models import FailureReason, Song, SongState
from app.songs.planning import ArtistNameRefused, HarmfulTextRefused
from app.songs.schemas import SongWishes
from app.songs.service import SongNotFinished

ERRORS_OF_FAILURES = {
    FailureReason.ARTIST_NAME: ArtistNameRefused,
    FailureReason.HARMFUL_TEXT: HarmfulTextRefused,
    FailureReason.UNAVAILABLE: ServiceNotReady,
    FailureReason.OTHER: SongNotFinished,
}


class SongAnswer(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: UUID
    state: SongState
    title: str | None
    wishes: SongWishes

    length_ms: int
    real_length_ms: int | None

    created_at: datetime
    place_in_line: int | None
    usual_seconds: int | None

    failure: ErrorAnswer | None


def describe_failure(song: Song, language: Language) -> ErrorAnswer | None:
    if song.failure_reason is not None:
        return make_error_answer(ERRORS_OF_FAILURES[song.failure_reason], language)

    if song.state is SongState.NEEDS_REVIEW:
        return make_error_answer(SongNotFinished, language)

    return None


def describe_song(session: Session, song: Song, language: Language) -> SongAnswer:
    return SongAnswer(
        id=song.public_id,
        state=song.state,
        title=song.title,
        wishes=SongWishes.model_validate(song, from_attributes=True),
        length_ms=song.length_ms,
        real_length_ms=song.real_length_ms,
        created_at=song.created_at,
        place_in_line=find_place_in_line(session, song),
        usual_seconds=find_usual_seconds(session),
        failure=describe_failure(song, language),
    )
