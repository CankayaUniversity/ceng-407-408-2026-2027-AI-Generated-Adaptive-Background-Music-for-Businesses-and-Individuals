import json
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from threading import Event

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.clients.language_model.service import LanguageModelRefused, LanguageModelUnavailable
from app.clients.music.service import (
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
from app.songs.models import FailureReason, Song, SongState, WorkError, WorkKind, WorkResult
from app.songs.planning import read_recent_songs
from app.songs.schemas import Visibility
from app.users.models import User
from tests.samples import add_ready_song, add_user, change_user
from tests.songs.samples import (
    ARRANGEMENT,
    FITTING_RECIPES,
    GOOD_AUDIO,
    LISTENER,
    PRICE,
    PROMPT,
    FirstRecipeLanguageModel,
    LanguageModelOfALeavingPerson,
    SampleLanguageModel,
    SampleMusicService,
    add_song,
    answer_with,
    cancel,
    find_song,
    find_work,
    make_audio,
    run,
)

pytestmark = pytest.mark.usefixtures("music_settings", "large_budget")


class Crash(BaseException):
    pass


SHORT_AUDIO = make_audio(14_999)


def refuse(reason: str) -> str:
    return json.dumps({"result": "refusal", "reason": reason})


def find_errors(kind: WorkKind) -> list[WorkError | None]:
    return [work.error for work in find_work(kind)]


def read_audio(song: Song) -> bytes | None:
    assert song.file_name is not None

    return read_file(song.file_name)


def count_locks() -> int:
    query = sa.text("SELECT pid FROM pg_locks WHERE locktype = 'advisory' AND classid = 1")

    with engine.connect() as connection:
        return len(connection.execute(query).all())


def test_a_song_becomes_ready_with_its_audio_and_its_records() -> None:
    song = add_song()
    language_model = SampleLanguageModel()
    music = SampleMusicService()

    made = run(song, music, language_model)

    assert made.state is SongState.READY
    assert made.service_song_id == "service-song"
    assert made.real_length_ms == 30_000
    assert made.started_at is not None
    assert made.ended_at is not None
    assert read_audio(made) == GOOD_AUDIO
    assert music.prompts == [PROMPT]
    assert json.loads(language_model.texts[0])["wish"] == "piano"

    [fitting, plan] = find_work(WorkKind.PLAN)
    [paid] = find_work(WorkKind.MUSIC)

    assert (plan.service, plan.model, plan.cost) == ("example", "words-1", None)
    assert fitting.result is plan.result is WorkResult.SUCCEEDED
    assert (paid.service, paid.model, paid.cost) == ("sample", "music-1", PRICE)
    assert paid.result is WorkResult.SUCCEEDED
    assert paid.ended_at is not None


def test_a_song_keeps_its_plan_beside_the_wishes() -> None:
    made = run(add_song(), SampleMusicService())

    assert made.title == LISTENER["title"]
    assert made.description == LISTENER["description"]
    assert made.sound_tags == LISTENER["tags"]
    assert made.genre == ARRANGEMENT["genre"]
    assert made.tempo == ARRANGEMENT["tempo"]
    assert (made.recipe, made.lead) == (None, "steel-string guitar")
    assert made.tags == ["calm"]
    assert made.visibility is Visibility.PRIVATE
    assert made.play_count == 0


def test_each_question_has_a_record() -> None:
    run(add_song(), SampleMusicService(), SampleLanguageModel("not json"))

    assert find_errors(WorkKind.PLAN) == [None, None, None]


def test_the_last_twenty_songs_of_the_user_come_from_the_database(user: User) -> None:
    before_today = datetime.now(UTC) - timedelta(days=2)

    for number in range(22):
        made_at = before_today + timedelta(minutes=number)
        add_ready_song(user, title=f"Song {number}", lead="oud", created_at=made_at)

    run(add_song(), SampleMusicService(), SampleLanguageModel(answer_with(title="Secret")))

    with Session(engine) as session:
        recent = read_recent_songs(session, making.select_recent_songs(add_song(user=user)))

    assert [(song.title, song.lead) for song in recent] == [
        (f"Song {number}", "oud") for number in range(21, 1, -1)
    ]


def test_a_title_from_a_person_stays_out_of_the_question(user: User) -> None:
    add_ready_song(user, title="Tarkan")
    language_model = SampleLanguageModel()

    run(add_song(user=user), SampleMusicService(), language_model)

    assert len(language_model.texts) == 1
    assert "Tarkan" not in language_model.texts[0]


def test_a_song_without_a_wish_comes_from_a_recipe() -> None:
    language_model = FirstRecipeLanguageModel()

    made = run(add_song(wish=""), SampleMusicService(), language_model)

    [recipe, *_] = json.loads(language_model.texts[0])["recipes"]

    assert made.state is SongState.READY
    assert made.recipe in FITTING_RECIPES
    assert [made.lead] == recipe["leads"]
    assert (made.recipe, made.genre, made.tempo) == (
        recipe["name"],
        recipe["genre"],
        recipe["tempo"],
    )


def test_a_song_fails_without_music_when_nobody_chooses_its_recipes() -> None:
    language_model = SampleLanguageModel()
    language_model.fitting = ["", ""]
    music = SampleMusicService()

    song = run(add_song(), music, language_model)

    assert (song.state, song.failure_reason) == (SongState.FAILED, FailureReason.OTHER)
    assert (language_model.texts, music.prompts) == ([], [])


def test_a_song_of_a_person_who_leaves_during_the_question_ends() -> None:
    user = add_user()
    change_user(user, venue_type="cafe")
    song = add_song(user=user)
    language_model = LanguageModelOfALeavingPerson(user.id)
    music = SampleMusicService()

    make_song(lambda _: language_model, lambda _: music, song.id)

    assert (len(language_model.rooms), language_model.texts, music.prompts) == (1, [], [])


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
    assert find_errors(WorkKind.PLAN) == [None, WorkError.INTERRUPTED, None, None]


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
    assert len(find_work(WorkKind.PLAN)) == 2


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
    assert music.prompts == [PROMPT, "Epic rock"]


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
