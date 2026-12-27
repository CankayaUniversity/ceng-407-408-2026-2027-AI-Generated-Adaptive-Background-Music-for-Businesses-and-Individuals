import json
from collections.abc import Callable, Sequence
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Any, override
from uuid import uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.schemas import NewMusicSettings
from app.admin.service import write_provider
from app.clients.language_model.service import Question
from app.clients.music.service import MadeSong
from app.core.database import engine
from app.songs.checks import FEWEST_SUPPORTING_PLAYERS
from app.songs.fitting import FittingRecipes
from app.songs.making import make_song
from app.songs.models import FailureReason, Song, SongState, Work, WorkKind
from app.songs.recipes import RECIPES
from app.songs.schemas import NewSong
from app.songs.service import cancel_song, create_song
from app.users.deletion import delete_person
from app.users.models import User
from tests.samples import add_ready_song, add_user

FRAME = b"\xff\xfb\x90\x64"
PRICE = Decimal("0.0750")


def make_audio(length_ms: int) -> bytes:
    return FRAME + bytes(length_ms * 16 - len(FRAME))


GOOD_AUDIO = make_audio(30_000)

type Step = Callable[[], object]


ARRANGEMENT: dict[str, object] = {
    "genre": "folk",
    "recipe": None,
    "style": "soft folk",
    "tempo": 72,
    "mood": "calm and open",
    "rhythm": "slow 3/4 on the thumb of the guitar",
    "harmony": "G major with a flat seventh",
    "lead": {"instrument": "steel-string guitar", "playing": "short phrases with long rests"},
    "support": [
        {"instrument": "cello", "playing": "one long note in each bar"},
        {"instrument": "harmonium", "playing": "quiet chords"},
    ],
    "voice": None,
    "sound": "close and dry",
    "course": ["guitar alone", "the cello comes in", "the cello leads"],
    "avoid": ["drum kit", "synths", "strings"],
}

LISTENER: dict[str, object] = {
    "title": "Quiet Rain",
    "description": "A soft guitar for a slow morning.",
    "tags": ["calm", "guitar"],
}

PROMPT = """\
Instrumental only. soft folk, 72 BPM.
Mood: calm and open.
Rhythm: slow 3/4 on the thumb of the guitar.
Harmony: G major with a flat seventh.
Lead: steel-string guitar, short phrases with long rests.
With: cello, one long note in each bar; harmonium, quiet chords.
Sound: close and dry.
Course: Start with this: guitar alone. the cello comes in. At the end: the cello leads.
Leave out: vocals, choir, humming, drum kit, synths, strings."""


def make_idea(**changes: object) -> dict[str, dict[str, object]]:
    assert changes.keys() <= ARRANGEMENT.keys() | LISTENER.keys()

    return {
        part: values | {name: value for name, value in changes.items() if name in values}
        for part, values in (("arrangement", ARRANGEMENT), ("listener", LISTENER))
    }


def make_plan(**changes: object) -> dict[str, object]:
    return {"result": "plan", **make_idea(**changes)}


def answer_with(**changes: object) -> str:
    return json.dumps(make_plan(**changes))


def follow_recipe(recipe: dict[str, Any], sections: int, **words: object) -> dict[str, object]:
    [lead, *_] = recipe["leads"]
    core = [name for name in recipe["core"] if name != lead]
    players = [*core, *recipe["support"]][: max(len(core) + 1, FEWEST_SUPPORTING_PLAYERS)]

    return make_plan(
        recipe=recipe["name"],
        genre=recipe["genre"],
        tempo=recipe["tempo"],
        lead={"instrument": lead, "playing": "short phrases with long rests"},
        support=[{"instrument": name, "playing": "quiet notes"} for name in players],
        course=[f"step {number}" for number in range(sections)],
        **words,
    )


FITTING_RECIPES = [recipe.name for recipe in RECIPES[::10]]


def write_fitting(recipes: Sequence[str] = FITTING_RECIPES) -> str:
    return json.dumps({"recipes": recipes})


def asks_for_recipes(question: Question) -> bool:
    return question.answer_schema.get("title") == FittingRecipes.__name__


class SampleLanguageModel:
    service = "example"
    model = "words-1"

    def __init__(self, *answers: str | BaseException) -> None:
        self.answers = list(answers)
        self.fitting: list[str | BaseException] = []
        self.texts: list[str] = []
        self.rooms: list[str] = []

    def ask_about_text(self, question: Question, text: str) -> str:
        assert question.instructions

        if asks_for_recipes(question):
            self.rooms.append(text)
            answer = self.fitting.pop(0) if self.fitting else write_fitting()
        else:
            self.texts.append(text)
            answer = self.answers.pop(0) if self.answers else answer_with()

        if isinstance(answer, BaseException):
            raise answer

        return answer


class LanguageModelOfALeavingPerson(SampleLanguageModel):
    def __init__(self, user_id: int) -> None:
        super().__init__()

        self.user_id = user_id

    @override
    def ask_about_text(self, question: Question, text: str) -> str:
        with Session(engine) as session, session.begin():
            delete_person(session, session.get_one(User, self.user_id))

        return super().ask_about_text(question, text)


class FirstRecipeLanguageModel(SampleLanguageModel):
    @override
    def ask_about_text(self, question: Question, text: str) -> str:
        if asks_for_recipes(question):
            return super().ask_about_text(question, text)

        request = json.loads(text)
        title = f"Song {len(self.texts) + 1}"

        self.answers = [
            json.dumps(follow_recipe(request["recipes"][0], request["sections"], title=title))
        ]

        return super().ask_about_text(question, text)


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

    with Session(engine) as session, session.begin():
        write_provider(session, settings)
