from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

from app.clients.storage import FileType, save_file
from app.songs.models import FailureReason, Song, SongState, Work, WorkError, WorkKind, WorkResult
from app.songs.schemas import SHORTEST_SONG_MS
from app.users.models import User
from tests.browser.content import CONTENT, SampleSong, make_id
from tests.browser.services import make_music
from tests.samples import add_ready_song, save

NOW = datetime.now(UTC)
LARGE_NUMBER = 1_284_560
DOLLARS_PER_SECOND = Decimal("0.0025")


def add_work(song: Song, seconds: int, **values: object) -> None:
    started_at = song.created_at + timedelta(seconds=9)

    work = {
        "song_id": song.id,
        "user_id": song.user_id,
        "kind": WorkKind.MUSIC,
        "service": "example",
        "model": "music-1",
        "cost": DOLLARS_PER_SECOND * song.length_ms / 1000,
        "asked_at": started_at,
        "started_at": started_at,
        "ended_at": started_at + timedelta(seconds=seconds),
        "result": WorkResult.SUCCEEDED,
    }

    save(Work(**(work | values)))


def add_playable_song(maker: User, sample: SampleSong, days_ago: int, plays: int) -> Song:
    valence, texture, energy = sample.mood
    length_ms = sample.seconds * 1000
    created_at = NOW - timedelta(days=days_ago, hours=plays % 12, minutes=plays % 50)

    song = add_ready_song(
        maker,
        public_id=make_id(sample.title),
        valence=valence,
        texture=texture,
        energy=energy,
        title=sample.title,
        description=sample.description,
        genre=sample.genre,
        tempo=sample.tempo,
        sound_tags=sample.tags,
        visibility=sample.visibility,
        length_ms=max(length_ms, SHORTEST_SONG_MS),
        real_length_ms=length_ms,
        play_count=plays,
        created_at=created_at,
        started_at=created_at,
        ended_at=created_at + timedelta(minutes=1),
    )

    save_file(str(song.file_name), make_music(length_ms), FileType.MP3)
    add_work(song, seconds=38 + plays % 30)

    return song


def add_songs(people: dict[str, User]) -> list[Song]:
    for number, sample in enumerate(CONTENT.songs_of_kule):
        add_playable_song(people["kule"], sample, days_ago=number, plays=number)

    return [
        add_playable_song(
            people[sample.maker],
            sample,
            days_ago=number % 21,
            plays=LARGE_NUMBER if number == 0 else number * 37 % 211 + 3,
        )
        for number, sample in enumerate(CONTENT.songs)
    ]


def add_ended_song(maker: User, hours_ago: int, state: SongState, **values: object) -> Song:
    created_at = NOW - timedelta(hours=hours_ago)

    wishes = {
        "wish": "",
        "valence": 0.2,
        "texture": -0.4,
        "energy": 0.1,
        "length_ms": 120_000,
        "instrumental": True,
        "title_language": maker.language,
    }

    return save(
        Song(
            user_id=maker.id,
            request_id=uuid4(),
            state=state,
            created_at=created_at,
            ended_at=created_at + timedelta(minutes=2),
            **(wishes | values),
        )
    )


def add_songs_with_a_problem(maker: User) -> Song:
    unknown = add_ended_song(maker, 30, SongState.NEEDS_REVIEW)
    add_work(unknown, 95, result=WorkResult.UNKNOWN, error=WorkError.RESULT_UNKNOWN)

    refused = add_ended_song(maker, 7, SongState.FAILED, failure_reason=FailureReason.ARTIST_NAME)
    add_work(refused, 2, result=WorkResult.FAILED, error=WorkError.REFUSED, cost=0)

    add_ended_song(maker, 31, SongState.CANCELED)

    failed = add_ended_song(
        maker,
        5,
        SongState.FAILED,
        failure_reason=FailureReason.UNAVAILABLE,
        wish=CONTENT.wish_that_failed,
    )
    add_work(failed, 3, result=WorkResult.FAILED, error=WorkError.UNREACHABLE, cost=0)

    return failed
