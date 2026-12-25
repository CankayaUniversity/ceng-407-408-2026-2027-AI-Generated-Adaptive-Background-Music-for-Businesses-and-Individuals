from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.notifications.models import Notification
from app.songs.lock import lock_song
from app.songs.models import FailureReason, Song, SongState
from app.songs.removal import delete_songs_of_person
from app.songs.service import find_song_status
from app.songs.statuses import SongStatus
from app.users.models import User
from tests.samples import add_ready_song, sign_in
from tests.songs.samples import (
    SampleLanguageModel,
    SampleMusicService,
    add_finished_song,
    add_song,
    cancel,
    run,
    save_music_settings,
)

pytestmark = pytest.mark.usefixtures("music_settings", "large_budget")


def read_status(song: Song) -> SongStatus:
    with Session(engine) as session:
        return find_song_status(session, session.get_one(User, song.user_id), song.public_id)


def start_earlier(song: Song, seconds: int) -> None:
    started_at = datetime.now(UTC) - timedelta(seconds=seconds)

    with engine.begin() as connection:
        connection.execute(sa.update(Song).where(Song.id == song.id).values(started_at=started_at))


def list_news(user: User) -> list[tuple[str, int | None]]:
    with Session(engine) as session:
        news = session.scalars(sa.select(Notification).where(Notification.user_id == user.id))

        return [(entry.kind.value, entry.song_id) for entry in news]


def test_without_finished_songs_the_time_is_not_known() -> None:
    assert read_status(add_song()).seconds_left is None


def test_a_song_in_line_waits_for_the_next_free_place() -> None:
    save_music_settings(songs_at_once=2)
    add_finished_song(60)
    songs = [add_song() for _ in range(5)]

    def list_seconds_left() -> list[int | None]:
        return [read_status(song).seconds_left for song in songs]

    assert list_seconds_left() == pytest.approx([60, 60, 120, 120, 180], abs=2)

    start_earlier(songs[1], seconds=500)

    assert list_seconds_left() == pytest.approx([60, 0, 60, 120, 120], abs=2)


def test_a_song_in_line_without_a_song_in_work_starts_soon() -> None:
    save_music_settings(songs_at_once=1)
    add_finished_song(60)
    working, waiting = add_song(), add_song()

    with engine.begin() as connection:
        connection.execute(sa.delete(Song).where(Song.id == working.id))

    assert read_status(waiting).seconds_left == 60


def delete_with_its_maker(song: Song) -> None:
    with Session(engine) as session, session.begin():
        delete_songs_of_person(session, session.get_one(User, song.user_id))


@pytest.mark.parametrize("drop", [cancel, delete_with_its_maker])
def test_a_song_in_line_waits_for_the_request_of_a_dropped_song(
    drop: Callable[[Song], None],
) -> None:
    save_music_settings(songs_at_once=1)
    add_finished_song(60)
    first, second = add_song(), add_song()

    with lock_song(first.id):
        drop(first)

        assert read_status(second).seconds_left == pytest.approx(120, abs=2)


@pytest.mark.parametrize(("seconds_in_work", "left"), [(20, 40), (500, 0)])
def test_the_time_of_a_song_in_work_gets_shorter(seconds_in_work: int, left: int) -> None:
    add_finished_song(60)
    song = add_song()
    start_earlier(song, seconds_in_work)

    status = read_status(song)

    assert status.place_in_line is None
    assert status.seconds_left is not None
    assert left - 2 <= status.seconds_left <= left


def test_a_ready_song_comes_with_its_card_and_a_message(user: User) -> None:
    song = run(add_song(user=user), SampleMusicService())
    status = read_status(song)

    assert (status.state, status.place_in_line, status.seconds_left) == ("ready", None, None)
    assert status.song is not None
    assert (status.song.title, status.song.is_mine) == ("Quiet Rain", True)
    assert list_news(user) == [("song_ready", song.id)]


@pytest.mark.parametrize(
    ("music", "language_model", "state"),
    [
        (SampleMusicService(), SampleLanguageModel("", ""), "failed"),
        (SampleMusicService(b""), SampleLanguageModel(), "needs_review"),
    ],
)
def test_a_song_that_did_not_work_tells_its_maker_one_time(
    user: User, music: SampleMusicService, language_model: SampleLanguageModel, state: str
) -> None:
    song = run(add_song(user=user), music, language_model)
    run(song, music)

    assert song.state == state
    assert list_news(user) == [("song_failed", song.id)]


@pytest.mark.parametrize(
    ("state", "reason"),
    [
        *((SongState.FAILED, reason) for reason in FailureReason),
        (SongState.NEEDS_REVIEW, None),
    ],
)
def test_a_status_has_the_reason_of_a_failure(
    user: User, state: SongState, reason: FailureReason | None
) -> None:
    song = add_ready_song(user, state=state, failure_reason=reason)

    status = sign_in(user).get(f"/api/songs/{song.public_id}/status").json()

    assert (status["state"], status["failure"], status["song"]) == (state, reason, None)


def test_a_canceled_song_sends_no_message(user: User) -> None:
    cancel(add_song(user=user))

    assert list_news(user) == []


@pytest.fixture
def queries() -> Iterator[list[str]]:
    seen: list[str] = []

    def add_query(*details: object) -> None:
        seen.append(str(details[2]))

    sa.event.listen(engine, "before_cursor_execute", add_query)

    yield seen

    sa.event.remove(engine, "before_cursor_execute", add_query)


def test_a_status_needs_few_queries(user: User, queries: list[str]) -> None:
    save_music_settings(songs_at_once=1)
    add_finished_song(60)
    add_song()
    song = add_song(user=user)
    client = sign_in(user)
    queries.clear()

    assert client.get(f"/api/songs/{song.public_id}/status").status_code == 200
    assert len(queries) <= 8


def test_a_long_list_of_finished_songs_needs_no_query_for_each(
    user: User, queries: list[str]
) -> None:
    client = sign_in(user)

    for _ in range(5):
        add_ready_song(user)

    queries.clear()

    assert len(client.get("/api/songs").json()["items"]) == 5
    assert len(queries) <= 7
