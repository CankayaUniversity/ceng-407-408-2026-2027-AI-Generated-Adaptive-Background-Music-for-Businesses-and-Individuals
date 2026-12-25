from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from decimal import Decimal
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.songs.allowance import LineIsFull, SongsUsedUp, find_song_allowance
from app.songs.models import Song, Work, WorkKind, WorkResult
from app.users.models import User
from tests.samples import (
    add_ready_song,
    count_waiting_connections,
    save,
    sign_in,
    wait_until,
    write_site_choices,
)
from tests.songs.samples import PRICE, SampleMusicService, add_song, cancel, find_song, run

pytestmark = pytest.mark.usefixtures("music_settings")

START_OF_TODAY = datetime.now(ZoneInfo("Europe/Istanbul")).replace(
    hour=0, minute=0, second=0, microsecond=0
)


def count_left(user: User) -> int:
    with Session(engine) as session:
        return find_song_allowance(session, user).left_today


def add_work(song: Song, cost: Decimal) -> None:
    now = sa.func.now()

    save(
        Work(
            song_id=song.id,
            user_id=song.user_id,
            kind=WorkKind.MUSIC,
            asked_at=song.created_at,
            service="sample",
            model="music-1",
            cost=cost,
            result=WorkResult.SUCCEEDED,
            ended_at=now,
        )
    )


def test_a_new_person_has_all_songs_of_the_day(user: User) -> None:
    write_site_choices(songs_each_day=4)

    assert sign_in(user).get("/api/songs/allowance").json() == {
        "left_today": 4,
        "each_day": 4,
        "in_line": 0,
        "in_line_at_most": 3,
    }


def test_the_songs_of_a_person_count_only_for_this_person(user: User, other_user: User) -> None:
    add_song(user=user)
    add_ready_song(user)

    answer = sign_in(user).get("/api/songs/allowance").json()

    assert (answer["left_today"], answer["in_line"]) == (8, 1)
    assert count_left(other_user) == 10


def test_three_songs_in_line_are_enough(user: User) -> None:
    songs = [add_song(user=user) for _ in range(3)]

    with pytest.raises(LineIsFull):
        add_song(user=user)

    cancel(songs[0])

    assert add_song(user=user).id > songs[-1].id


def test_the_last_song_of_the_day_ends_the_day(user: User) -> None:
    write_site_choices(songs_each_day=2)
    add_ready_song(user)
    add_song(user=user)

    with pytest.raises(SongsUsedUp):
        add_song(user=user)


def test_no_songs_are_allowed_when_the_admin_says_so(user: User) -> None:
    write_site_choices(songs_each_day=0)

    with pytest.raises(SongsUsedUp):
        add_song(user=user)


@pytest.mark.parametrize(
    ("time_after_the_start", "left"),
    [(timedelta(microseconds=-1), 10), (timedelta(0), 9)],
    ids=["yesterday", "today"],
)
def test_the_day_starts_at_midnight_in_istanbul(
    user: User, time_after_the_start: timedelta, left: int
) -> None:
    add_ready_song(user, created_at=START_OF_TODAY + time_after_the_start)

    assert count_left(user) == left


@pytest.mark.usefixtures("large_budget")
def test_a_song_that_was_canceled_counts_only_when_it_cost_money(user: User) -> None:
    free, paid = add_song(user=user), add_song(user=user)

    cancel(free)
    assert count_left(user) == 9

    run(paid, SampleMusicService(before_answer=lambda: cancel(paid)))
    assert count_left(user) == 9


def test_a_song_that_failed_before_it_cost_money_does_not_count(
    user: User, set_budget: Callable[[str | None], None]
) -> None:
    set_budget("0")

    song = run(add_song(user=user), SampleMusicService())

    assert song.failure_reason == "unavailable"
    assert count_left(user) == 10


@pytest.mark.parametrize("cost", [PRICE, Decimal(0)])
def test_a_deleted_song_still_counts(user: User, cost: Decimal) -> None:
    song = add_ready_song(user)
    add_work(song, cost)

    assert count_left(user) == 9
    assert sign_in(user).delete(f"/api/songs/{song.public_id}").status_code == 204
    assert count_left(user) == 9


@pytest.mark.usefixtures("large_budget")
def test_a_deleted_song_counts_for_the_day_of_its_request(user: User) -> None:
    song = add_song(user=user)

    with engine.begin() as connection:
        connection.execute(sa.update(Song).values(created_at=START_OF_TODAY - timedelta(minutes=5)))

    run(song, SampleMusicService())

    assert count_left(user) == 10
    assert sign_in(user).delete(f"/api/songs/{song.public_id}").status_code == 204
    assert count_left(user) == 10


def test_two_requests_at_the_same_time_with_one_song_left_make_one_song(user: User) -> None:
    write_site_choices(songs_each_day=1)
    client = sign_in(user)

    def ask(_: int) -> int:
        body = {"request_id": str(uuid4()), "valence": 0, "texture": 0, "energy": 0}

        return client.post("/api/songs", json=body).status_code

    with ThreadPoolExecutor(max_workers=2) as threads:
        with Session(engine) as session, session.begin():
            session.execute(sa.select(User.id).where(User.id == user.id).with_for_update())

            answers = threads.map(ask, range(2))

            wait_until(lambda: count_waiting_connections() == 2)

        assert sorted(answers) == [202, 409]

    with Session(engine) as session:
        assert len(session.scalars(sa.select(Song.id)).all()) == 1


def test_the_refusals_have_their_own_codes(user: User) -> None:
    client = sign_in(user)

    def ask() -> dict[str, str]:
        body = {"request_id": str(uuid4()), "valence": 0, "texture": 0, "energy": 0}

        answer: dict[str, str] = client.post("/api/songs", json=body).json()

        return answer

    for _ in range(3):
        assert ask()["state"] == "working"

    assert ask()["code"] == "line_is_full"

    write_site_choices(songs_each_day=3)

    with engine.begin() as connection:
        connection.execute(sa.update(Song).values(state="canceled", ended_at=sa.func.now()))

    for _ in range(3):
        add_ready_song(user)

    assert ask()["code"] == "songs_used_up"


def test_the_same_request_is_answered_when_nothing_is_left(user: User) -> None:
    write_site_choices(songs_each_day=1)
    song = add_song(user=user)
    body = {"request_id": str(song.request_id), "valence": 0, "texture": 0, "energy": 0}

    answer = sign_in(user).post("/api/songs", json=body)

    assert answer.status_code == 202
    assert answer.json()["id"] == str(find_song(song).public_id)
