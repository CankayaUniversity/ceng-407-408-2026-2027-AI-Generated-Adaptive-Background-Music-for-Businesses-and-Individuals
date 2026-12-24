import json
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from threading import Event
from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.clients.language_model import LanguageModelRefused, LanguageModelUnavailable
from app.clients.music.service import (
    MadeSong,
    PromptRefused,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
)
from app.clients.storage import (
    FileType,
    StorageUnavailable,
    delete_file,
    read_file,
    save_file,
)
from app.core.database import engine
from app.songs import making
from app.songs.lock import lock_song
from app.songs.making import TryAgainLater, make_song
from app.songs.models import FailureReason, Song, SongState, Work, WorkError, WorkKind, WorkResult
from app.songs.schemas import NewSong
from app.songs.service import cancel_song, create_song

pytestmark = pytest.mark.usefixtures("empty_songs")

FRAME = b"\xff\xfb\x90\x64"
PRICE = Decimal("0.0750")


class Crash(BaseException):
    pass


def make_audio(length_ms: int) -> bytes:
    return FRAME + bytes(length_ms * 16 - len(FRAME))


GOOD_AUDIO = make_audio(30_000)
SHORT_AUDIO = make_audio(14_999)

type Step = Callable[[], object]


def answer_with(title: str = "Quiet Rain", prompt: str = "Soft folk at 72 BPM.") -> str:
    return json.dumps({"result": "plan", "title": title, "prompt": prompt})


def refuse(reason: str) -> str:
    return json.dumps({"result": "refusal", "reason": reason})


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


def add_song(wish: str = "piano") -> Song:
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
            "title_language": "en",
            "length_ms": 30_000,
        }
    )

    with Session(engine, expire_on_commit=False) as session:
        return create_song(session, new_song)


def find_song(song: Song) -> Song:
    with Session(engine) as session:
        return session.get_one(Song, song.id)


def find_work(kind: WorkKind) -> list[Work]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(Work).where(Work.kind == kind).order_by(Work.id)))


def find_errors(kind: WorkKind) -> list[WorkError | None]:
    return [work.error for work in find_work(kind)]


def cancel(song: Song) -> None:
    with Session(engine) as session:
        cancel_song(session, song.public_id)


def read_audio(song: Song) -> bytes | None:
    assert song.file_name is not None

    return read_file(song.file_name)


def count_locks() -> int:
    query = sa.text("SELECT pid FROM pg_locks WHERE locktype = 'advisory' AND classid = 1")

    with engine.connect() as connection:
        return len(connection.execute(query).all())


def run(
    song: Song, music: SampleMusicService, language_model: SampleLanguageModel | None = None
) -> Song:
    make_song(language_model or SampleLanguageModel(), music, song.id)

    return find_song(song)


def test_a_song_becomes_ready_with_its_audio_and_its_records() -> None:
    song = add_song()
    language_model = SampleLanguageModel()
    music = SampleMusicService()

    made = run(song, music, language_model)

    assert made.state is SongState.READY
    assert made.title == "Quiet Rain"
    assert made.service_song_id == "service-song"
    assert made.real_length_ms == 30_000
    assert made.started_at is not None
    assert made.ended_at is not None
    assert read_audio(made) == GOOD_AUDIO
    assert music.prompts == ["Soft folk at 72 BPM."]
    assert json.loads(language_model.texts[0])["wish"] == "piano"

    [plan] = find_work(WorkKind.PLAN)
    [paid] = find_work(WorkKind.MUSIC)

    assert (plan.service, plan.model, plan.cost) == ("example", "words-1", None)
    assert plan.result is WorkResult.SUCCEEDED
    assert (paid.service, paid.model, paid.cost) == ("sample", "music-1", PRICE)
    assert paid.result is WorkResult.SUCCEEDED
    assert paid.ended_at is not None


def test_each_question_has_a_record() -> None:
    run(add_song(), SampleMusicService(), SampleLanguageModel("not json"))

    assert find_errors(WorkKind.PLAN) == [None, None]


def test_the_last_twenty_titles_come_from_the_database() -> None:
    for number in range(22):
        title = answer_with(title=f"Song {number}")
        run(add_song(), SampleMusicService(), SampleLanguageModel(title))

    language_model = SampleLanguageModel()
    run(add_song(), SampleMusicService(), language_model)

    titles = json.loads(language_model.texts[0])["recent_titles"]

    assert titles == [f"Song {number}" for number in range(21, 1, -1)]


def test_a_finished_song_is_not_made_again() -> None:
    song = add_song()
    music = SampleMusicService()

    run(song, music)
    run(song, music)

    assert len(music.prompts) == 1


def test_a_second_worker_at_the_same_time_sends_no_request() -> None:
    song = add_song()
    is_working = Event()
    may_end = Event()

    def wait() -> None:
        is_working.set()
        assert may_end.wait(10)

    music = SampleMusicService(before_answer=wait)

    with ThreadPoolExecutor(max_workers=1) as threads:
        first = threads.submit(run, song, music)
        assert is_working.wait(10)

        try:
            assert run(song, music).state is SongState.WORKING
        finally:
            may_end.set()

        assert first.result(10).state is SongState.READY

    assert len(music.prompts) == 1


def test_many_workers_at_the_same_time_send_one_request() -> None:
    song = add_song()
    music = SampleMusicService()

    with ThreadPoolExecutor(max_workers=8) as threads:
        list(threads.map(lambda _: run(song, music), range(16)))

    assert find_song(song).state is SongState.READY
    assert len(music.prompts) == 1


def crash(*_: object) -> None:
    raise Crash


def save_and_crash(name: str, content: bytes, file_type: FileType) -> None:
    save_file(name, content, file_type)

    raise Crash


@pytest.mark.parametrize(
    ("function", "replacement", "state", "requests"),
    [
        ("make_prompt", crash, SongState.READY, 1),
        ("make_music", crash, SongState.READY, 1),
        ("save_result", crash, SongState.NEEDS_REVIEW, 1),
        ("save_file", crash, SongState.NEEDS_REVIEW, 1),
        ("save_file", save_and_crash, SongState.READY, 1),
        ("end_song", crash, SongState.READY, 1),
    ],
    ids=[
        "before the plan",
        "after the plan",
        "after the answer",
        "before the audio is saved",
        "after the audio is saved",
        "before the end",
    ],
)
def test_a_stop_at_each_step_gives_no_second_paid_request(
    monkeypatch: pytest.MonkeyPatch,
    function: str,
    replacement: Callable[..., None],
    state: SongState,
    requests: int,
) -> None:
    song = add_song()
    music = SampleMusicService()

    with monkeypatch.context() as patched:
        patched.setattr(making, function, replacement)

        with pytest.raises(Crash):
            run(song, music)

    assert find_song(song).state is SongState.WORKING
    assert run(song, music).state is state
    assert run(song, music).state is state
    assert len(music.prompts) == requests


def test_a_stop_during_the_plan_asks_again() -> None:
    song = add_song()
    music = SampleMusicService()

    with pytest.raises(Crash):
        run(song, music, SampleLanguageModel(Crash()))

    assert run(song, music).state is SongState.READY
    assert find_errors(WorkKind.PLAN) == [WorkError.INTERRUPTED, None]


def test_a_stop_during_the_paid_request_keeps_the_cost() -> None:
    song = add_song()
    music = SampleMusicService(Crash())

    with pytest.raises(Crash):
        run(song, music)

    assert run(song, music).state is SongState.NEEDS_REVIEW
    assert len(music.prompts) == 1

    [paid] = find_work(WorkKind.MUSIC)

    assert paid.error is WorkError.INTERRUPTED
    assert paid.result is WorkResult.UNKNOWN
    assert paid.cost == PRICE


@pytest.mark.parametrize("error", [ServiceBusy, ServiceUnreachable])
def test_a_service_that_starts_no_work_gets_three_tries(error: type[Exception]) -> None:
    song = add_song()
    music = SampleMusicService(error(), error(), error())

    for _ in range(2):
        with pytest.raises(TryAgainLater):
            run(song, music)

        assert find_song(song).state is SongState.WORKING

    failed = run(song, music)
    run(song, music)

    assert failed.state is SongState.FAILED
    assert failed.failure_reason is FailureReason.OTHER
    assert len(music.prompts) == 3
    assert [work.cost for work in find_work(WorkKind.MUSIC)] == [Decimal(0)] * 3
    assert len(find_work(WorkKind.PLAN)) == 1


def test_a_busy_service_can_answer_later() -> None:
    song = add_song()
    music = SampleMusicService(ServiceBusy())

    with pytest.raises(TryAgainLater):
        run(song, music)

    assert run(song, music).state is SongState.READY


def test_a_language_model_without_an_answer_gets_three_tries() -> None:
    song = add_song()
    music = SampleMusicService()
    language_model = SampleLanguageModel(*[LanguageModelUnavailable() for _ in range(3)])

    for _ in range(2):
        with pytest.raises(TryAgainLater):
            run(song, music, language_model)

    assert run(song, music, language_model).state is SongState.FAILED
    assert len(language_model.texts) == 3
    assert music.prompts == []


def test_a_language_model_can_answer_after_a_timeout() -> None:
    song = add_song()
    music = SampleMusicService()

    with pytest.raises(TryAgainLater):
        run(song, music, SampleLanguageModel(LanguageModelUnavailable()))

    assert run(song, music).state is SongState.READY


def test_the_tries_of_the_plan_and_the_music_count_together() -> None:
    song = add_song()
    music = SampleMusicService(ServiceBusy(), ServiceBusy())

    with pytest.raises(TryAgainLater):
        run(song, music, SampleLanguageModel(LanguageModelUnavailable()))

    with pytest.raises(TryAgainLater):
        run(song, music)

    assert run(song, music).state is SongState.FAILED


@pytest.mark.parametrize(
    ("answers", "reason"),
    [
        ([refuse("artist_name")], FailureReason.ARTIST_NAME),
        ([refuse("harmful_text")], FailureReason.HARMFUL_TEXT),
        (["", ""], FailureReason.OTHER),
        ([LanguageModelRefused()], FailureReason.OTHER),
    ],
)
def test_a_song_without_a_plan_fails_with_its_reason(
    answers: list[str | BaseException], reason: FailureReason
) -> None:
    music = SampleMusicService()

    song = run(add_song(), music, SampleLanguageModel(*answers))

    assert song.state is SongState.FAILED
    assert song.failure_reason is reason
    assert music.prompts == []


@pytest.mark.parametrize(
    ("error", "state", "work_error", "cost"),
    [
        (ServiceRefused(401), SongState.FAILED, WorkError.REFUSED, Decimal(0)),
        (PromptRefused(None), SongState.FAILED, WorkError.PROMPT_REFUSED, Decimal(0)),
        (ResultUnknown(), SongState.NEEDS_REVIEW, WorkError.RESULT_UNKNOWN, PRICE),
    ],
)
def test_an_error_without_another_try_ends_the_song(
    error: Exception, state: SongState, work_error: WorkError, cost: Decimal
) -> None:
    song = add_song()
    music = SampleMusicService(error)

    assert run(song, music).state is state
    assert run(song, music).state is state
    assert len(music.prompts) == 1

    [paid] = find_work(WorkKind.MUSIC)

    assert (paid.error, paid.cost) == (work_error, cost)


def test_a_suggestion_is_used_one_time() -> None:
    music = SampleMusicService(PromptRefused("Epic rock"))

    song = run(add_song(), music)

    assert song.state is SongState.READY
    assert song.prompt == "Epic rock"
    assert music.prompts == ["Soft folk at 72 BPM.", "Epic rock"]


def test_a_second_suggestion_is_not_used() -> None:
    music = SampleMusicService(PromptRefused("Epic rock"), PromptRefused("Slow rock"))

    song = run(add_song(), music)

    assert song.state is SongState.FAILED
    assert len(music.prompts) == 2


def test_a_song_that_is_canceled_while_it_waits_sends_no_request() -> None:
    song = add_song()
    language_model = SampleLanguageModel()
    music = SampleMusicService()

    cancel(song)

    assert run(song, music, language_model).state is SongState.CANCELED
    assert language_model.texts == []
    assert music.prompts == []


def test_a_cancel_during_the_plan_sends_no_paid_request(monkeypatch: pytest.MonkeyPatch) -> None:
    song = add_song()
    music = SampleMusicService()

    def cancel_and_plan(*_: object) -> str:
        cancel(song)

        return "Soft folk"

    monkeypatch.setattr(making, "make_prompt", cancel_and_plan)

    assert run(song, music).state is SongState.CANCELED
    assert music.prompts == []


@pytest.mark.parametrize("answer", [GOOD_AUDIO, ResultUnknown()])
def test_a_cancel_during_the_music_saves_no_audio_and_keeps_the_cost(
    answer: bytes | BaseException,
) -> None:
    song = add_song()
    music = SampleMusicService(answer, before_answer=lambda: cancel(song))

    canceled = run(song, music)

    assert canceled.state is SongState.CANCELED
    assert canceled.file_name is None
    assert [work.cost for work in find_work(WorkKind.MUSIC)] == [PRICE]


@pytest.mark.parametrize("stops_too", [False, True])
def test_a_cancel_while_the_audio_is_saved_deletes_it(
    monkeypatch: pytest.MonkeyPatch, stops_too: bool
) -> None:
    song = add_song()
    music = SampleMusicService()
    names: list[str] = []

    def save_and_cancel(name: str, content: bytes, file_type: FileType) -> None:
        save_file(name, content, file_type)
        names.append(name)
        cancel(song)

        if stops_too:
            raise Crash

    monkeypatch.setattr(making, "save_file", save_and_cancel)

    if stops_too:
        with pytest.raises(Crash):
            run(song, music)

        assert read_file(names[0]) == GOOD_AUDIO

    canceled = run(song, music)

    assert canceled.state is SongState.CANCELED
    assert canceled.file_name is None
    assert read_file(names[0]) is None


@pytest.mark.parametrize("audio", [SHORT_AUDIO, b"RIFF" + bytes(480_000)])
def test_short_or_strange_audio_is_kept_for_a_review(audio: bytes) -> None:
    song = run(add_song(), SampleMusicService(audio))

    assert song.state is SongState.NEEDS_REVIEW
    assert read_audio(song) == audio

    [paid] = find_work(WorkKind.MUSIC)

    assert (paid.error, paid.cost) == (WorkError.WRONG_AUDIO, PRICE)


def test_blank_audio_is_not_saved() -> None:
    song = run(add_song(), SampleMusicService(b""))

    assert song.state is SongState.NEEDS_REVIEW
    assert song.file_name is None
    assert song.service_song_id == "service-song"


def test_short_audio_is_not_ready_after_a_stop(monkeypatch: pytest.MonkeyPatch) -> None:
    song = add_song()
    music = SampleMusicService(SHORT_AUDIO)

    with monkeypatch.context() as patched:
        patched.setattr(making, "save_file", save_and_crash)

        with pytest.raises(Crash):
            run(song, music)

    recovered = run(song, music)

    assert recovered.state is SongState.NEEDS_REVIEW
    assert read_audio(recovered) == SHORT_AUDIO
    assert len(music.prompts) == 1


class SlowStorage:
    def __init__(self, *errors: Exception, seconds_for_each_save: int = 0) -> None:
        self.errors = list(errors)
        self.seconds_for_each_save = seconds_for_each_save
        self.now = 0.0
        self.waits: list[float] = []
        self.saves = 0

    def monotonic(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.waits.append(seconds)
        self.now += seconds

    def save_file(self, name: str, content: bytes, file_type: FileType) -> None:
        self.saves += 1
        self.now += self.seconds_for_each_save

        if self.errors:
            raise self.errors.pop(0)

        save_file(name, content, file_type)

    def replace_in(self, patched: pytest.MonkeyPatch) -> None:
        for name in ("monotonic", "sleep", "save_file"):
            patched.setattr(making, name, getattr(self, name))


def test_the_audio_is_saved_again_after_a_storage_error(monkeypatch: pytest.MonkeyPatch) -> None:
    storage = SlowStorage(StorageUnavailable())
    storage.replace_in(monkeypatch)
    music = SampleMusicService()

    song = run(add_song(), music)

    assert song.state is SongState.READY
    assert read_audio(song) == GOOD_AUDIO
    assert storage.waits == [1]
    assert len(music.prompts) == 1


@pytest.mark.parametrize(("seconds_for_each_save", "waits"), [(0, [1, 2, 4, 8, 16]), (26, [1])])
def test_a_storage_that_stays_away_leaves_the_song_for_a_review(
    monkeypatch: pytest.MonkeyPatch, seconds_for_each_save: int, waits: list[float]
) -> None:
    errors = [StorageUnavailable() for _ in range(10)]
    storage = SlowStorage(*errors, seconds_for_each_save=seconds_for_each_save)
    song = add_song()
    music = SampleMusicService()

    with monkeypatch.context() as patched:
        storage.replace_in(patched)

        with pytest.raises(StorageUnavailable):
            run(song, music)

    assert storage.waits == waits
    assert storage.saves == len(waits) + 1
    assert storage.now <= 60
    assert find_song(song).state is SongState.WORKING
    assert run(song, music).state is SongState.NEEDS_REVIEW
    assert len(music.prompts) == 1


def test_another_error_of_the_storage_is_not_tried_again(monkeypatch: pytest.MonkeyPatch) -> None:
    storage = SlowStorage(ZeroDivisionError())
    storage.replace_in(monkeypatch)

    with pytest.raises(ZeroDivisionError):
        run(add_song(), SampleMusicService())

    assert storage.saves == 1


def test_a_lost_file_needs_a_review(monkeypatch: pytest.MonkeyPatch) -> None:
    song = add_song()
    music = SampleMusicService()

    with monkeypatch.context() as patched:
        patched.setattr(making, "end_song", crash)

        with pytest.raises(Crash):
            run(song, music)

    delete_file(str(find_song(song).file_name))

    assert run(song, music).state is SongState.NEEDS_REVIEW


@pytest.mark.parametrize("error", [Crash(), ValueError()])
def test_an_error_frees_the_lock(error: BaseException) -> None:
    song = add_song()

    assert isinstance(engine.pool, sa.QueuePool)

    connections_in_use = engine.pool.checkedout()

    with pytest.raises(type(error)):
        run(song, SampleMusicService(error, before_answer=check_lock_is_held))

    assert count_locks() == 0
    assert engine.pool.checkedout() == connections_in_use

    with lock_song(song.id) as is_locked:
        assert is_locked


def check_lock_is_held() -> None:
    assert count_locks() == 1


def test_a_locked_connection_never_goes_back_to_the_pool() -> None:
    assert isinstance(engine.pool, sa.QueuePool)

    before = engine.pool.checkedout()

    with lock_song(7):
        assert engine.pool.checkedout() == before
        assert count_locks() == 1

        with lock_song(7) as is_locked:
            assert not is_locked

        assert count_locks() == 1

    assert count_locks() == 0


def test_a_lost_connection_frees_the_lock() -> None:
    end_connection = sa.text(
        "SELECT pg_terminate_backend(pid) FROM pg_locks WHERE locktype = 'advisory' AND classid = 1"
    )

    with pytest.raises(OperationalError), lock_song(7), engine.connect() as connection:
        connection.execute(end_connection)

    with lock_song(7) as is_locked:
        assert is_locked


def test_the_cost_is_an_exact_number() -> None:
    column = sa.inspect(engine).get_columns("work")
    [cost] = [found["type"] for found in column if found["name"] == "cost"]

    assert isinstance(cost, sa.Numeric)
    assert not isinstance(cost, sa.Float)
    assert (cost.precision, cost.scale) == (10, 4)
