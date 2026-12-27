import json
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from time import sleep
from typing import override

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.models import Provider
from app.clients.language_model.service import Question
from app.clients.music.service import MadeSong, ServiceBusy
from app.core.database import engine
from app.core.queue import MOST_SONGS_AT_ONCE, Queue, queue
from app.core.tasks import run_lost_tasks_again
from app.songs import tasks
from app.songs.line import SONGS_FOR_THE_USUAL_TIME, find_place_in_line, find_usual_seconds
from app.songs.models import Song, SongState, WorkKind
from app.songs.removal import delete_songs_of_person
from app.songs.service import SongAlreadyEnded, lock_own_song
from app.songs.states import change_state
from app.songs.tasks import make_waiting_song, take_care_of_songs
from app.users.models import User
from tests.samples import count_waiting_connections, wait_until
from tests.songs.samples import (
    SampleLanguageModel,
    SampleMusicService,
    add_finished_song,
    add_song,
    answer_with,
    asks_for_recipes,
    cancel,
    find_song,
    find_work,
    is_unavailable,
    save_music_settings,
)
from tests.songs.slow_worker import start_slow_worker

type FindTaskStates = Callable[[str], list[str]]
type RunTasks = Callable[[], None]
type StartTask = Callable[[str], None]
type UseServices = Callable[[SampleLanguageModel, SampleMusicService], None]

pytestmark = pytest.mark.usefixtures("empty_queue", "music_settings", "large_budget")


class EchoLanguageModel(SampleLanguageModel):
    @override
    def ask_about_text(self, question: Question, text: str) -> str:
        answer = super().ask_about_text(question, text)

        if asks_for_recipes(question):
            return answer

        wish = json.loads(text)["wish"]

        return answer_with(title=wish, mood=wish)


class CountingMusicService(SampleMusicService):
    def __init__(self) -> None:
        super().__init__()

        self.lock = Lock()
        self.open_requests = 0
        self.most_open_requests = 0

    def count(self, change: int) -> None:
        with self.lock:
            self.open_requests += change
            self.most_open_requests = max(self.most_open_requests, self.open_requests)

    @override
    def make_song(self, prompt: str, length_ms: int, *, instrumental: bool) -> MadeSong:
        self.count(1)
        sleep(0.2)
        made = super().make_song(prompt, length_ms, instrumental=instrumental)
        self.count(-1)

        return made


def find_states(songs: list[Song]) -> list[SongState]:
    return [find_song(song).state for song in songs]


def find_place(song: Song) -> int | None:
    with Session(engine) as session:
        return find_place_in_line(session, session.get_one(Song, song.id))


def delete_songs(user: User) -> None:
    with Session(engine) as session, session.begin():
        delete_songs_of_person(session, user)


def test_five_songs_with_two_places_are_made_in_order(
    use_services: UseServices, find_task_states: FindTaskStates
) -> None:
    save_music_settings(songs_at_once=2)
    music = CountingMusicService()
    use_services(EchoLanguageModel(), music)
    songs = [add_song(wish=f"Song {number}") for number in range(5)]

    assert find_states(songs) == [SongState.WORKING] * 2 + [SongState.WAITING] * 3
    assert find_task_states(make_waiting_song.name) == ["todo"] * 2

    def is_done() -> bool:
        queue.run_worker(
            queues=[Queue.MUSIC],
            concurrency=MOST_SONGS_AT_ONCE,
            wait=False,
            install_signal_handlers=False,
            listen_notify=False,
        )

        return find_states(songs) == [SongState.READY] * 5

    wait_until(is_done)

    with Session(engine) as session:
        in_order_of_the_start = session.scalars(sa.select(Song.id).order_by(Song.started_at)).all()

    assert in_order_of_the_start == [song.id for song in songs]
    assert music.most_open_requests == 2
    assert len(music.prompts) == 5


def test_a_song_in_line_uses_no_request_no_try_and_no_restart(
    use_services: UseServices, start_periodic_task: StartTask, run_waiting_tasks: RunTasks
) -> None:
    save_music_settings(songs_at_once=1)
    language_model, music = SampleLanguageModel(), SampleMusicService(ServiceBusy())
    use_services(language_model, music)
    busy, waiting = add_song(), add_song()

    for _ in range(5):
        start_periodic_task(take_care_of_songs.name)
        run_waiting_tasks()

    assert find_states([busy, waiting]) == [SongState.WORKING, SongState.WAITING]
    assert find_song(waiting).restarts == 0
    assert len(language_model.texts) == len(music.prompts) == 1
    assert {work.song_id for kind in WorkKind for work in find_work(kind)} == {busy.id}


def test_requests_at_the_same_time_cannot_take_the_same_place() -> None:
    save_music_settings(songs_at_once=2)

    with ThreadPoolExecutor(max_workers=8) as threads:
        songs = list(threads.map(lambda _: add_song(), range(16)))

    assert find_states(songs).count(SongState.WORKING) == 2


def test_two_free_places_are_not_given_away_two_times() -> None:
    save_music_settings(songs_at_once=1)
    songs = [add_song() for _ in range(6)]
    save_music_settings(songs_at_once=3)

    with ThreadPoolExecutor(max_workers=2) as threads:
        with Session(engine) as session, session.begin():
            session.execute(sa.select(Provider).with_for_update())

            fills = [threads.submit(tasks.fill_free_places) for _ in range(2)]
            wait_until(lambda: count_waiting_connections() == 2)

        for fill in fills:
            fill.result(10)

    assert find_states(songs) == [SongState.WORKING] * 3 + [SongState.WAITING] * 3


def test_a_canceled_song_keeps_its_place_until_the_request_ends(
    use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    save_music_settings(songs_at_once=1)
    first, second = add_song(wish="First"), add_song(wish="Second")
    states: list[SongState] = []

    def cancel_first() -> None:
        if not states:
            cancel(first)
            states.append(find_song(second).state)

    use_services(EchoLanguageModel(), SampleMusicService(before_answer=cancel_first))

    run_waiting_tasks()

    assert states == [SongState.WAITING]
    assert find_states([first, second]) == [SongState.CANCELED, SongState.READY]


def test_the_request_of_a_deleted_song_keeps_its_place_until_it_ends(
    user: User, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    save_music_settings(songs_at_once=1)
    add_song(user=user)
    second = add_song()
    states: list[SongState] = []

    def delete_first() -> None:
        if not states:
            delete_songs(user)
            tasks.fill_free_places()
            states.append(find_song(second).state)

    use_services(SampleLanguageModel(), SampleMusicService(before_answer=delete_first))

    run_waiting_tasks()

    assert states == [SongState.WAITING]
    assert find_song(second).state is SongState.READY


def test_a_canceled_song_without_a_request_gives_its_place_away() -> None:
    save_music_settings(songs_at_once=1)
    first, second = add_song(), add_song()

    cancel(first)

    assert find_song(second).state is SongState.WORKING


def test_a_deleted_song_without_a_request_gives_its_place_away(
    user: User, use_services: UseServices, run_waiting_tasks: RunTasks
) -> None:
    save_music_settings(songs_at_once=1)
    use_services(SampleLanguageModel(), SampleMusicService(ServiceBusy()))
    add_song(user=user)
    second = add_song()
    run_waiting_tasks()

    assert find_song(second).state is SongState.WAITING

    delete_songs(user)
    run_waiting_tasks()

    assert find_song(second).state is SongState.READY


@pytest.mark.parametrize("is_canceled", [False, True])
def test_a_killed_worker_gives_its_place_back(
    tmp_path: Path,
    use_services: UseServices,
    start_periodic_task: StartTask,
    run_waiting_tasks: RunTasks,
    is_canceled: bool,
) -> None:
    save_music_settings(songs_at_once=1)
    first, second = add_song(), add_song()

    with start_slow_worker(tmp_path / "requests"):
        if is_canceled:
            cancel(first)

        assert find_song(second).state is SongState.WAITING

    music = SampleMusicService()
    use_services(EchoLanguageModel(), music)

    with engine.begin() as connection:
        connection.execute(sa.text("UPDATE procrastinate_workers SET last_heartbeat = '-infinity'"))
        connection.execute(sa.text("DELETE FROM procrastinate_jobs WHERE queue_name = 'care'"))

    for task in (run_lost_tasks_again, take_care_of_songs):
        start_periodic_task(task.name)
        run_waiting_tasks()

    first_state = SongState.CANCELED if is_canceled else SongState.NEEDS_REVIEW

    assert find_states([first, second]) == [first_state, SongState.READY]
    assert len(music.prompts) == 1


def test_the_care_starts_a_line_that_stopped(
    use_services: UseServices, start_periodic_task: StartTask, run_waiting_tasks: RunTasks
) -> None:
    save_music_settings(songs_at_once=1)
    use_services(SampleLanguageModel(), SampleMusicService())
    first, second = add_song(), add_song()

    with engine.begin() as connection:
        connection.execute(sa.text("DELETE FROM procrastinate_jobs"))
        connection.execute(
            sa.update(Song)
            .where(Song.id == first.id)
            .values(state=SongState.CANCELED, ended_at=sa.func.now())
        )

    start_periodic_task(take_care_of_songs.name)
    run_waiting_tasks()

    assert find_song(second).state is SongState.READY
    assert find_song(second).restarts == 0


def test_without_music_settings_a_song_fails_at_once(find_task_states: FindTaskStates) -> None:
    save_music_settings(songs_at_once=1)
    working, waiting = add_song(), add_song()

    with engine.begin() as connection:
        connection.execute(sa.delete(Provider))

    new = add_song()

    assert find_song(working).state is SongState.WORKING
    assert is_unavailable(waiting)
    assert is_unavailable(new)
    assert find_task_states(make_waiting_song.name) == ["todo"]


def test_a_lower_number_waits_for_the_running_songs(
    use_services: UseServices,
) -> None:
    use_services(EchoLanguageModel(), SampleMusicService())
    running = [add_song(wish=f"Song {number}") for number in range(3)]
    save_music_settings(songs_at_once=1)
    new = add_song()

    for song in running[:2]:
        make_waiting_song(song_id=song.id)

        assert find_song(new).state is SongState.WAITING

    make_waiting_song(song_id=running[2].id)

    assert find_states(running) == [SongState.READY] * 3
    assert find_song(new).state is SongState.WORKING


def end(song: Song) -> None:
    make_waiting_song(song_id=song.id)


@pytest.mark.parametrize("action", [cancel, end])
def test_no_song_is_locked_while_the_settings_are_awaited(
    use_services: UseServices, action: Callable[[Song], None]
) -> None:
    use_services(SampleLanguageModel(), SampleMusicService())
    song = add_song()

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            session.execute(sa.select(Provider).with_for_update())

            done = threads.submit(action, song)
            wait_until(lambda: count_waiting_connections() == 1)

            locked = session.get_one(Song, song.id, with_for_update={"nowait": True})

            assert locked.ended_at is not None

        done.result(10)


def cancel_if_open(song: Song) -> None:
    try:
        cancel(song)
    except SongAlreadyEnded:
        assert find_song(song).state is SongState.READY


def test_an_end_and_a_cancel_at_the_same_time_do_not_block_each_other(
    use_services: UseServices,
) -> None:
    save_music_settings(songs_at_once=1)
    use_services(EchoLanguageModel(), SampleMusicService())

    with ThreadPoolExecutor(max_workers=8) as threads:
        for number in range(10):
            songs = [add_song(wish=f"Song {number} {part}") for part in range(5)]
            cancels = [threads.submit(cancel_if_open, song) for song in reversed(songs)]
            actions = cancels + [threads.submit(end, song) for song in songs[:2]]

            for action in actions:
                action.result(20)

            assert set(find_states(songs)) <= {SongState.READY, SongState.CANCELED}


def test_a_song_that_is_canceled_while_the_line_moves_never_starts(user: User) -> None:
    save_music_settings(songs_at_once=1)
    add_song()
    waiting = add_song(user=user)
    save_music_settings(songs_at_once=2)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            song = lock_own_song(session, user, waiting.public_id)
            fill = threads.submit(tasks.fill_free_places)
            wait_until(lambda: count_waiting_connections() == 1)

            change_state(session, song, SongState.CANCELED)

        fill.result(10)

    assert find_song(waiting).state is SongState.CANCELED


def test_the_place_counts_only_songs_that_wait() -> None:
    save_music_settings(songs_at_once=1)
    working, first, second, third = [add_song() for _ in range(4)]

    assert [find_place(song) for song in (working, first, second, third)] == [None, 1, 2, 3]

    cancel(first)

    assert [find_place(song) for song in (first, second, third)] == [None, 1, 2]


def test_a_song_that_starts_after_it_was_read_is_still_next() -> None:
    save_music_settings(songs_at_once=1)
    first, second = add_song(), add_song()

    with Session(engine) as session:
        read_before_the_start = session.get_one(Song, second.id)

        cancel(first)

        assert find_song(second).state is SongState.WORKING
        assert find_place_in_line(session, read_before_the_start) == 1


def find_usual_time() -> int | None:
    with Session(engine) as session:
        return find_usual_seconds(session, length_ms=30_000)


def test_the_usual_time_is_the_middle_of_the_ready_songs_of_a_similar_length() -> None:
    add_song()

    assert find_usual_time() is None

    for seconds in (40, 50, 600):
        add_finished_song(seconds)

    add_finished_song(300, length_ms=300_000)

    for state in (SongState.CANCELED, SongState.NEEDS_REVIEW):
        add_finished_song(300, state=state)

    assert find_usual_time() == 50


def test_only_the_last_songs_set_the_usual_time() -> None:
    for seconds, hours_ago in ((500, 2), (60, 1)):
        for _ in range(SONGS_FOR_THE_USUAL_TIME):
            add_finished_song(seconds, hours_ago)

    assert find_usual_time() == 60
