from collections.abc import Sequence
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.orm import Session

from app.moods.schemas import Scores
from app.songs.cards import SongCard, make_song_cards
from app.songs.line import find_place_in_line, find_starts_of_taken_places, find_usual_seconds
from app.songs.models import FailureReason, Song, SongState
from app.songs.schemas import Genre
from app.songs.states import OPEN_STATES
from app.users.models import User


class SongStatus(Scores):
    id: UUID
    title: str | None
    state: SongState
    failure: FailureReason | None
    place_in_line: int | None
    seconds_left: int | None
    created_at: datetime
    genre: Genre | None
    song: SongCard | None


def find_seconds_to_end(started_at: datetime | None, usual_seconds: int) -> float:
    if started_at is None:
        return usual_seconds

    seconds_in_work = (datetime.now(UTC) - started_at).total_seconds()

    return max(usual_seconds - seconds_in_work, 0)


def find_seconds_to_start(session: Session, place_in_line: int, usual_seconds: int) -> float:
    starts = find_starts_of_taken_places(session)
    seconds_to_free_places = [find_seconds_to_end(start, usual_seconds) for start in starts] or [0]

    rounds, place = divmod(place_in_line - 1, len(seconds_to_free_places))

    return seconds_to_free_places[place] + rounds * usual_seconds


def find_progress(session: Session, song: Song) -> tuple[int | None, int | None]:
    if song.state not in OPEN_STATES:
        return None, None

    place_in_line = find_place_in_line(session, song)
    usual_seconds = find_usual_seconds(session, song.length_ms)

    if usual_seconds is None:
        return place_in_line, None

    seconds_left = find_seconds_to_end(song.started_at, usual_seconds)

    if place_in_line is not None:
        seconds_left += find_seconds_to_start(session, place_in_line, usual_seconds)

    return place_in_line, round(seconds_left)


def make_song_statuses(session: Session, songs: Sequence[Song], user: User) -> list[SongStatus]:
    ready_songs = [song for song in songs if song.state is SongState.READY]
    cards = {card.id: card for card in make_song_cards(session, ready_songs, user)}
    statuses: list[SongStatus] = []

    for song in songs:
        place_in_line, seconds_left = find_progress(session, song)

        statuses.append(
            SongStatus(
                id=song.public_id,
                title=song.title,
                state=song.state,
                failure=song.failure_reason,
                place_in_line=place_in_line,
                seconds_left=seconds_left,
                created_at=song.created_at,
                song=cards.get(song.public_id),
                valence=song.valence,
                texture=song.texture,
                energy=song.energy,
                genre=song.genre,
            )
        )

    return statuses
