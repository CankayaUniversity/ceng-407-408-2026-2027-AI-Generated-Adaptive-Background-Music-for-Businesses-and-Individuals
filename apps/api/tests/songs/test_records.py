from concurrent.futures import ThreadPoolExecutor
from itertools import product
from uuid import UUID, uuid4

import pytest
import sqlalchemy as sa
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.errors import NotFound
from app.songs.models import Song, SongState
from app.songs.schemas import NewSong
from app.songs.service import SongAlreadyEnded, cancel_song, create_song
from app.songs.states import NEXT_STATES, WrongStateChange, change_state
from tests.songs.samples import save_music_settings

pytestmark = pytest.mark.usefixtures("empty_songs", "music_settings")

WISHES = {
    "valence": 0.4,
    "texture": -0.6,
    "energy": -0.3,
    "tags": ["calm"],
    "instrumental": True,
    "title_language": "tr",
}

ALLOWED = {
    ("waiting", "working"),
    ("waiting", "canceled"),
    ("working", "ready"),
    ("working", "canceled"),
    ("working", "failed"),
    ("working", "needs_review"),
}


def add_song(request_id: UUID | None = None, **changes: object) -> Song:
    new_song = NewSong.model_validate(WISHES | {"request_id": request_id or uuid4()} | changes)

    with Session(engine, expire_on_commit=False) as session:
        return create_song(session, new_song)


def count_songs() -> int:
    with Session(engine) as session:
        return session.scalars(sa.select(sa.func.count()).select_from(Song)).one()


def test_a_new_song_with_a_free_place_starts_with_the_usual_length() -> None:
    song = add_song()

    assert song.state is SongState.WORKING
    assert song.length_ms == 120_000
    assert song.tags == ["calm"]
    assert song.public_id != song.request_id


@pytest.mark.parametrize("length_ms", [30_000, 300_000])
def test_the_shortest_and_the_longest_length_are_accepted(length_ms: int) -> None:
    assert add_song(length_ms=length_ms).length_ms == length_ms


@pytest.mark.parametrize("length_ms", [29_999, 300_001])
def test_another_length_is_refused(length_ms: int) -> None:
    with pytest.raises(ValidationError):
        add_song(length_ms=length_ms)


def test_the_same_request_gives_the_same_song() -> None:
    request_id = uuid4()

    assert add_song(request_id).id == add_song(request_id, wish="piano").id
    assert count_songs() == 1


def test_the_same_request_at_the_same_time_makes_one_song() -> None:
    request_id = uuid4()

    with ThreadPoolExecutor(max_workers=8) as threads:
        songs = list(threads.map(lambda _: add_song(request_id), range(16)))

    assert len({song.id for song in songs}) == 1
    assert count_songs() == 1


@pytest.mark.parametrize(
    "values",
    [
        {"valence": 1.1},
        {"texture": -1.1},
        {"energy": 2},
        {"length_ms": 29_999},
        {"state": "ready", "ended_at": sa.func.now()},
        {"state": "failed", "ended_at": sa.func.now()},
        {"failure_reason": "other"},
        {"state": "canceled"},
        {"ended_at": sa.func.now()},
    ],
)
def test_the_database_refuses_a_wrong_song(values: dict[str, object]) -> None:
    song = add_song()

    with pytest.raises(IntegrityError), engine.begin() as connection:
        connection.execute(sa.update(Song).where(Song.id == song.id).values(values))


@pytest.mark.parametrize(("old", "new"), list(product(SongState, SongState)))
def test_only_the_allowed_state_changes_work(old: SongState, new: SongState) -> None:
    song = Song(state=old)

    if (old, new) in ALLOWED:
        change_state(song, new)

        assert song.state is new
    else:
        with pytest.raises(WrongStateChange):
            change_state(song, new)

        assert song.state is old


def test_each_state_has_its_next_states() -> None:
    assert set(NEXT_STATES) == set(SongState)


def test_a_waiting_song_is_canceled_at_once_and_only_one_time() -> None:
    save_music_settings(songs_at_once=1)
    add_song()
    song = add_song()

    assert song.state is SongState.WAITING

    with Session(engine) as session:
        first = cancel_song(session, song.public_id).ended_at
        second = cancel_song(session, song.public_id)

        assert second.state is SongState.CANCELED
        assert second.ended_at == first


def test_a_song_that_ended_cannot_be_canceled() -> None:
    song = add_song()

    with engine.begin() as connection:
        connection.execute(
            sa.update(Song).values(state=SongState.NEEDS_REVIEW, ended_at=sa.func.now())
        )

    with Session(engine) as session, pytest.raises(SongAlreadyEnded):
        cancel_song(session, song.public_id)


def test_an_unknown_song_is_not_found() -> None:
    with Session(engine) as session, pytest.raises(NotFound):
        cancel_song(session, uuid4())
