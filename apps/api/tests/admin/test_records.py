from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction, SettingsGroup
from app.core.database import engine
from app.songs.models import Work, WorkError, WorkKind, WorkResult
from app.users.models import User
from tests.samples import add_ready_song, save, sign_in

WORK = "/api/admin/work"
AUDIT = "/api/admin/audit"


def test_the_list_of_work_shows_each_request(admin: User, user: User) -> None:
    started = datetime(2026, 12, 1, 9, 0, tzinfo=UTC)
    song = add_ready_song(user)

    finished = save(
        Work(
            song_id=song.id,
            kind=WorkKind.MUSIC,
            asked_at=song.created_at,
            service="sample",
            model="music-1",
            cost=Decimal("0.3000"),
            result=WorkResult.FAILED,
            error=WorkError.WRONG_AUDIO,
            started_at=started,
            ended_at=started + timedelta(seconds=4.5),
        )
    )
    save(Work(kind=WorkKind.PLAN, service="example", model="words-1"))

    running, failed = sign_in(admin).get(WORK).json()["items"]

    assert failed == {
        "id": finished.id,
        "kind": "music",
        "service": "sample",
        "model": "music-1",
        "started_at": "2026-12-01T09:00:00Z",
        "seconds": 4.5,
        "cost": "0.3000",
        "result": "failed",
        "error": "wrong_audio",
        "song": {"id": str(song.public_id), "title": "Quiet Rain"},
    }
    assert (running["kind"], running["service"]) == ("plan", "example")
    assert {running[name] for name in ("seconds", "cost", "result", "error", "song")} == {None}


def test_the_list_of_work_has_pages(admin: User) -> None:
    for number in range(51):
        save(Work(kind=WorkKind.PLAN, service="example", model=f"words-{number}"))

    client = sign_in(admin)
    first = client.get(WORK).json()
    second = client.get(WORK, params={"cursor": first["next"]}).json()

    models = [entry["model"] for entry in first["items"] + second["items"]]

    assert models == [f"words-{number}" for number in reversed(range(51))]
    assert second["next"] is None


def test_the_list_of_actions_is_newest_first(admin: User, user: User) -> None:
    with Session(engine) as session, session.begin():
        record_action(session, admin, AuditAction.BLOCK_ACCOUNT, user)

    with Session(engine) as session, session.begin():
        record_action(session, admin, AuditAction.CHANGE_BUDGET, SettingsGroup.BUDGET)

    page = sign_in(admin).get(AUDIT).json()

    assert [(entry["action"], entry["target"]) for entry in page["items"]] == [
        ("change_budget", "budget"),
        ("block_account", user.username),
    ]
    assert set(page["items"][0]) == {"id", "made_at", "admin", "action", "target"}
    assert page["items"][0]["admin"] == admin.username
