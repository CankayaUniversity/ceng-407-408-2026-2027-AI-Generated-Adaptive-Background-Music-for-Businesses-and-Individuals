from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from time import monotonic, sleep
from zoneinfo import ZoneInfo

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.models import SiteSettings
from app.clients.music.service import (
    PromptRefused,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
)
from app.core.database import engine
from app.songs.budget import round_cost
from app.songs.making import TryAgainLater
from app.songs.models import FailureReason, Song, SongState, Work, WorkKind
from tests.songs.samples import (
    SampleLanguageModel,
    SampleMusicService,
    add_song,
    answer_with,
    cancel,
    find_song,
    find_work,
    run,
)

type SetBudget = Callable[[str | None], None]

pytestmark = pytest.mark.usefixtures("empty_songs", "empty_site_settings")


def add_cost(cost: str, started_at: datetime | None = None) -> None:
    work = Work(
        song_id=add_song().id,
        kind=WorkKind.MUSIC,
        service="sample",
        model="music-1",
        cost=Decimal(cost),
        started_at=started_at or datetime.now(UTC),
    )

    with Session(engine) as session, session.begin():
        session.add(work)


def make(song: Song, music: SampleMusicService) -> Song:
    own_title = answer_with(title=f"Song {song.id}")

    return run(song, music, SampleLanguageModel(own_title))


def is_stopped(song: Song, music: SampleMusicService) -> bool:
    return (
        song.state is SongState.FAILED
        and song.failure_reason is FailureReason.UNAVAILABLE
        and music.prompts == []
    )


@pytest.mark.parametrize(
    ("spent", "is_ready"), [("0.9250", True), ("0.9251", False), ("5.0000", False)]
)
def test_a_song_can_reach_the_budget_but_not_pass_it(
    set_budget: SetBudget, spent: str, is_ready: bool
) -> None:
    set_budget("1.00")
    add_cost(spent)
    music = SampleMusicService()

    song = make(add_song(), music)

    assert (song.state is SongState.READY) is is_ready
    assert is_stopped(song, music) is not is_ready
    assert len(find_work(WorkKind.MUSIC)) == (2 if is_ready else 1)


def test_without_settings_no_paid_request_is_sent() -> None:
    music = SampleMusicService()

    assert is_stopped(make(add_song(), music), music)


def test_without_a_budget_no_paid_request_is_sent(set_budget: SetBudget) -> None:
    set_budget(None)
    music = SampleMusicService()

    assert is_stopped(make(add_song(), music), music)


def test_a_stopped_song_stays_stopped_when_the_budget_grows(set_budget: SetBudget) -> None:
    set_budget("0")
    song = add_song()
    music = SampleMusicService()
    make(song, music)

    set_budget("10")

    assert is_stopped(make(song, music), music)
    assert make(add_song(), music).state is SongState.READY


def count_waiting_connections() -> int:
    query = sa.text(
        "SELECT pid FROM pg_stat_activity"
        " WHERE datname = current_database() AND wait_event_type = 'Lock'"
    )

    with engine.connect() as connection:
        return len(connection.execute(query).all())


def wait_for_waiting_connections(count: int) -> None:
    last_time = monotonic() + 10

    while count_waiting_connections() < count:
        assert monotonic() < last_time

        sleep(0.01)


def test_two_songs_at_the_same_time_cannot_pass_the_budget_together(
    set_budget: SetBudget,
) -> None:
    set_budget("0.10")
    songs = [add_song(), add_song()]
    music = SampleMusicService()

    with ThreadPoolExecutor(max_workers=2) as threads:
        with Session(engine) as session, session.begin():
            session.execute(sa.select(SiteSettings).with_for_update())

            runs = [threads.submit(make, song, music) for song in songs]
            wait_for_waiting_connections(2)

        states = {made.result(10).state for made in runs}

    assert states == {SongState.READY, SongState.FAILED}
    assert len(music.prompts) == 1


def test_a_running_request_counts(set_budget: SetBudget) -> None:
    set_budget("0.10")
    other_music = SampleMusicService()
    others: list[Song] = []

    music = SampleMusicService(before_answer=lambda: others.append(make(add_song(), other_music)))

    assert make(add_song(), music).state is SongState.READY
    assert is_stopped(others[0], other_music)


def test_a_lower_budget_stops_new_songs_but_not_the_running_one(set_budget: SetBudget) -> None:
    set_budget("10")
    music = SampleMusicService(before_answer=lambda: set_budget("0.01"))
    next_music = SampleMusicService()

    assert make(add_song(), music).state is SongState.READY
    assert is_stopped(make(add_song(), next_music), next_music)


def test_an_unknown_result_counts(set_budget: SetBudget) -> None:
    set_budget("0.10")
    make(add_song(), SampleMusicService(ResultUnknown()))
    music = SampleMusicService()

    assert is_stopped(make(add_song(), music), music)


def test_a_canceled_paid_request_counts(set_budget: SetBudget) -> None:
    set_budget("0.10")
    song = add_song()
    make(song, SampleMusicService(before_answer=lambda: cancel(song)))
    music = SampleMusicService()

    assert find_song(song).state is SongState.CANCELED
    assert is_stopped(make(add_song(), music), music)


@pytest.mark.parametrize("error", [ServiceRefused(401), PromptRefused(None)])
def test_a_refused_request_does_not_count(set_budget: SetBudget, error: Exception) -> None:
    set_budget("0.10")
    make(add_song(), SampleMusicService(error))

    assert make(add_song(), SampleMusicService()).state is SongState.READY


@pytest.mark.parametrize("error", [ServiceBusy, ServiceUnreachable])
def test_a_request_that_did_not_start_does_not_count(
    set_budget: SetBudget, error: type[Exception]
) -> None:
    set_budget("0.10")
    song = add_song()
    music = SampleMusicService(error())

    with pytest.raises(TryAgainLater):
        make(song, music)

    assert make(song, music).state is SongState.READY


@pytest.mark.parametrize(
    ("time_after_the_start", "is_ready"),
    [(timedelta(microseconds=-1), True), (timedelta(0), False)],
    ids=["last month", "this month"],
)
def test_only_this_month_in_turkiye_counts(
    set_budget: SetBudget, time_after_the_start: timedelta, is_ready: bool
) -> None:
    set_budget("0.10")
    now = datetime.now(ZoneInfo("Europe/Istanbul"))
    start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    add_cost("0.10", start + time_after_the_start)

    assert (make(add_song(), SampleMusicService()).state is SongState.READY) is is_ready


def test_a_cost_is_never_rounded_down() -> None:
    assert round_cost(Decimal("0.07500001")) == Decimal("0.0751")
    assert round_cost(Decimal("0.075")) == Decimal("0.0750")
