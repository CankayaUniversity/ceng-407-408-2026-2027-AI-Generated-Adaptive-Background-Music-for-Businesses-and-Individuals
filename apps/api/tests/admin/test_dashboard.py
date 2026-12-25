from datetime import UTC, date, datetime, time, timedelta
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from app.player.models import Play
from app.songs.models import SongState, Work, WorkError, WorkKind, WorkResult
from app.users.models import User
from tests.samples import add_ready_song, save, sign_in

ISTANBUL = ZoneInfo("Europe/Istanbul")
NO_DATA = {"songs": 0, "plays": 0, "problems": 0, "cost": "0"}


def find_day(days_ago: int) -> date:
    return datetime.now(ISTANBUL).date() - timedelta(days=days_ago)


def first_minute(days_ago: int) -> datetime:
    return datetime.combine(find_day(days_ago), time(0, 1), ISTANBUL).astimezone(UTC)


def add_work(moment: datetime, cost: str | None, error: WorkError | None = None) -> None:
    result = WorkResult.SUCCEEDED if error is None else WorkResult.FAILED

    save(
        Work(
            kind=WorkKind.MUSIC,
            asked_at=moment,
            service="sample",
            model="music-1",
            cost=None if cost is None else Decimal(cost),
            result=result,
            error=error,
            started_at=moment,
            ended_at=moment + timedelta(seconds=3),
        )
    )


def read(admin: User, days: int) -> dict[str, Any]:
    answer: dict[str, Any] = sign_in(admin).get(f"/api/admin/dashboard?days={days}").json()

    return answer


def test_a_new_site_has_a_row_without_data_for_each_day(admin: User) -> None:
    dashboard = read(admin, 3)

    assert dashboard == {
        **NO_DATA,
        "users": 1,
        "days": [{"day": find_day(ago).isoformat(), **NO_DATA} for ago in (2, 1, 0)],
    }


def test_a_day_starts_at_midnight_in_istanbul(admin: User, user: User) -> None:
    just_after_midnight = first_minute(1)
    just_before_midnight = just_after_midnight - timedelta(minutes=2)

    song = add_ready_song(user, ended_at=just_after_midnight)
    save(Play(user_id=user.id, song_id=song.id, played_at=just_before_midnight))
    save(Play(user_id=admin.id, song_id=song.id, played_at=just_after_midnight))
    add_work(just_after_midnight, "0.3000")
    add_work(just_after_midnight, "0.0500")
    add_work(just_before_midnight, None, WorkError.BUSY)

    dashboard = read(admin, 3)

    assert [
        (day["songs"], day["plays"], day["problems"], day["cost"]) for day in dashboard["days"]
    ] == [(0, 1, 1, "0"), (1, 1, 0, "0.3500"), (0, 0, 0, "0")]
    assert {name: dashboard[name] for name in ("users", *NO_DATA)} == {
        "users": 2,
        "songs": 1,
        "plays": 2,
        "problems": 1,
        "cost": "0.3500",
    }


def test_older_days_and_other_songs_do_not_count(admin: User) -> None:
    add_ready_song(admin, ended_at=first_minute(2))
    add_ready_song(admin, state=SongState.CANCELED)
    add_work(first_minute(2), "1")

    dashboard = read(admin, 2)

    assert {name: dashboard[name] for name in NO_DATA} == NO_DATA


@pytest.mark.parametrize(("days", "rows"), [("", 30), ("?days=1", 1), ("?days=90", 90)])
def test_the_number_of_days_can_be_chosen(admin: User, days: str, rows: int) -> None:
    assert len(sign_in(admin).get(f"/api/admin/dashboard{days}").json()["days"]) == rows


@pytest.mark.parametrize("days", ["0", "91", "many"])
def test_a_wrong_number_of_days_is_refused(admin: User, days: str) -> None:
    assert sign_in(admin).get(f"/api/admin/dashboard?days={days}").status_code == 422
