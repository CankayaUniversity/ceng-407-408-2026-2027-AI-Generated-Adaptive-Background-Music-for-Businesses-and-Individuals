from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.playlists.models import Playlist
from app.playlists.tasks import delete_old_playlists
from app.users.models import User
from tests.playlists.samples import add_playlist
from tests.samples import add_ready_song


@pytest.mark.usefixtures("empty_queue")
def test_each_night_removes_the_playlists_that_cannot_come_back(
    user: User,
    start_periodic_task: Callable[[str], None],
    run_waiting_tasks: Callable[[], None],
    find_task_states: Callable[[str], list[str]],
) -> None:
    now = datetime.now(UTC)
    song = add_ready_song(user)
    add_playlist(user, song, deleted_at=now - timedelta(days=1))
    deleted_today = add_playlist(user, song, deleted_at=now - timedelta(hours=23))
    in_use = add_playlist(user, song)

    start_periodic_task(delete_old_playlists.name)
    run_waiting_tasks()

    with Session(engine) as session:
        left = set(session.scalars(sa.select(Playlist.id)))

    assert find_task_states(delete_old_playlists.name) == ["succeeded"]
    assert left == {deleted_today.id, in_use.id}
