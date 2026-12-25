import json
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.schemas import NewMusicSettings
from app.admin.service import save_provider
from app.clients.music.service import MadeSong
from app.core.database import engine
from app.songs.making import make_song
from app.songs.models import FailureReason, Song, SongState, Work, WorkKind
from app.songs.schemas import NewSong
from app.songs.service import cancel_song, create_song
from app.users.models import User
from tests.samples import add_ready_song, add_user

FRAME = b"\xff\xfb\x90\x64"
PRICE = Decimal("0.0750")


def make_audio(length_ms: int) -> bytes:
    return FRAME + bytes(length_ms * 16 - len(FRAME))


GOOD_AUDIO = make_audio(30_000)

type Step = Callable[[], object]


PLAN = {
    "result": "plan",
    "title": "Quiet Rain",
    "description": "A soft guitar for a slow morning.",
    "genre": "folk",
    "tempo": 72,
    "tags": ["calm", "guitar"],
    "prompt": "Soft folk at 72 BPM.",
}


def answer_with(**changes: object) -> str:
    return json.dumps(PLAN | changes)


class SampleLanguageModel:
    service = "example"
    model = "words-1"

    def __init__(self, *answers: str | BaseException) -> None:
        self.answers = list(answers)
        self.texts: list[str] = []

    def ask_about_text(self, instructions: str, text: str) -> str:
        assert instructions

        self.texts.append(text)
        answer = self.answers.pop(0) if self.answers else answer_with()

        if isinstance(answer, BaseException):
            raise answer

        return answer


class SampleMusicService:
    name = "sample"
    model = "music-1"
    kilobits_per_second = 128

    def __init__(self, *answers: bytes | BaseException, before_answer: Step = lambda: None) -> None:
        self.answers = list(answers)
        self.before_answer = before_answer
        self.prompts: list[str] = []

    def find_price(self, length_ms: int) -> Decimal:
        return Decimal("0.15") * length_ms / 60_000

    def make_song(self, prompt: str, length_ms: int, *, instrumental: bool) -> MadeSong:
        assert length_ms == 30_000
        assert instrumental

        self.prompts.append(prompt)
        self.before_answer()
        answer = self.answers.pop(0) if self.answers else GOOD_AUDIO

        if isinstance(answer, BaseException):
            raise answer

        return MadeSong(service_id="service-song", audio=answer)


def add_song(wish: str = "piano", user: User | None = None) -> Song:
    new_song = NewSong.model_validate(
        {
            "request_id": uuid4(),
            "valence": 0.4,
            "texture": -0.6,
            "energy": -0.3,
            "summary": "A small cafe",
            "tags": ["calm"],
            "wish": wish,
            "instrumental": True,
            "length_ms": 30_000,
        }
    )

    with Session(engine, expire_on_commit=False) as session:
        return create_song(session, user or add_user(), new_song)


def add_finished_song(seconds: int, hours_ago: int = 0, **values: object) -> None:
    ended_at = datetime.now(UTC) - timedelta(hours=hours_ago)
    started_at = ended_at - timedelta(seconds=seconds)
    song = {"length_ms": 30_000, "started_at": started_at, "ended_at": ended_at}

    add_ready_song(add_user(), **(song | values))


def find_song(song: Song) -> Song:
    with Session(engine) as session:
        return session.get_one(Song, song.id)


def is_unavailable(song: Song) -> bool:
    found = find_song(song)

    return found.state is SongState.FAILED and found.failure_reason is FailureReason.UNAVAILABLE


def find_work(kind: WorkKind) -> list[Work]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(Work).where(Work.kind == kind).order_by(Work.id)))


def cancel(song: Song) -> None:
    with Session(engine) as session:
        cancel_song(session, session.get_one(User, song.user_id), song.public_id)


def run(
    song: Song, music: SampleMusicService, language_model: SampleLanguageModel | None = None
) -> Song:
    make_song(lambda _: language_model or SampleLanguageModel(), lambda _: music, song.id)

    return find_song(song)


def save_music_settings(songs_at_once: int) -> None:
    settings = NewMusicSettings.model_validate(
        {
            "kind": "music",
            "service": "elevenlabs",
            "model": "music-1",
            "songs_at_once": songs_at_once,
            "key": "example-key-1234",
        }
    )

    with Session(engine) as session:
        save_provider(session, settings)
