from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal
from itertools import product
from uuid import UUID, uuid4

import pytest
import sqlalchemy as sa
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.core.errors import NotFound
from app.songs.budget import find_costs_of_this_month
from app.songs.models import Like, Song, SongState, Work, WorkKind
from app.songs.schemas import NewSong
from app.songs.service import SongAlreadyEnded, cancel_song, create_song
from app.songs.states import NEXT_STATES, WrongStateChange, change_state
from app.users.models import User
from tests.samples import add_ready_song, add_user, save
from tests.songs.samples import save_music_settings

pytestmark = pytest.mark.usefixtures("music_settings")

WISHES = {
    "valence": 0.4,
    "texture": -0.6,
    "energy": -0.3,
    "tags": ["calm"],
    "instrumental": True,
}

READY = {
    "state": "ready",
    "ended_at": sa.func.now(),
    "title": "Quiet Rain",
    "description": "A soft guitar.",
    "genre": "folk",
    "tempo": 72,
    "sound_tags": ["calm"],
    "file_name": "file",
    "service_song_id": "service-song",
    "real_length_ms": 30_000,
}

ALLOWED = {
    ("waiting", "working"),
    ("waiting", "canceled"),
    ("working", "ready"),
    ("working", "canceled"),
    ("working", "failed"),
    ("working", "needs_review"),
}


def add_song(request_id: UUID | None = None, user: User | None = None, **changes: object) -> Song:
    new_song = NewSong.model_validate(WISHES | {"request_id": request_id or uuid4()} | changes)

    with Session(engine, expire_on_commit=False) as session:
        return create_song(session, user or add_user(), new_song)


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


def test_the_same_request_gives_the_same_song(user: User) -> None:
    request_id = uuid4()

    assert add_song(request_id, user).id == add_song(request_id, user, wish="piano").id
    assert count_songs() == 1


def test_the_same_request_of_another_user_gives_another_song(user: User, other_user: User) -> None:
    request_id = uuid4()

    own, other = add_song(request_id, user), add_song(request_id, other_user)

    assert (own.user_id, other.user_id) == (user.id, other_user.id)
    assert count_songs() == 2


def test_the_same_request_at_the_same_time_makes_one_song(user: User) -> None:
    request_id = uuid4()

    with ThreadPoolExecutor(max_workers=8) as threads:
        songs = list(threads.map(lambda _: add_song(request_id, user), range(16)))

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
        READY | {"title": None},
        READY | {"description": None},
        READY | {"genre": None},
        READY | {"tempo": None},
        READY | {"sound_tags": None},
        READY | {"file_name": None},
        {"tempo": 39},
        {"tempo": 221},
        {"play_count": -1},
        {"user_id": None},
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


def test_the_database_accepts_a_complete_song() -> None:
    song = add_song()

    with engine.begin() as connection:
        connection.execute(sa.update(Song).where(Song.id == song.id).values(READY))

    with Session(engine) as session:
        assert session.get_one(Song, song.id).state is SongState.READY


@pytest.mark.parametrize(("old", "new"), list(product(SongState, SongState)))
def test_only_the_allowed_state_changes_work(old: SongState, new: SongState) -> None:
    song = Song(state=old)
    session = Session(engine)

    if (old, new) in ALLOWED:
        change_state(session, song, new)

        assert song.state is new
    else:
        with pytest.raises(WrongStateChange):
            change_state(session, song, new)

        assert song.state is old


def test_each_state_has_its_next_states() -> None:
    assert set(NEXT_STATES) == set(SongState)


def test_a_waiting_song_is_canceled_at_once_and_only_one_time(user: User) -> None:
    save_music_settings(songs_at_once=1)
    add_song()
    song = add_song(user=user)

    assert song.state is SongState.WAITING

    with Session(engine) as session:
        first = cancel_song(session, user, song.public_id).ended_at
        second = cancel_song(session, user, song.public_id)

        assert second.state is SongState.CANCELED
        assert second.ended_at == first


def test_a_song_that_ended_cannot_be_canceled(user: User) -> None:
    song = add_song(user=user)

    with engine.begin() as connection:
        connection.execute(
            sa.update(Song).values(state=SongState.NEEDS_REVIEW, ended_at=sa.func.now())
        )

    with Session(engine) as session, pytest.raises(SongAlreadyEnded):
        cancel_song(session, user, song.public_id)


def test_nobody_can_cancel_an_unknown_song_or_a_song_of_another_user(
    user: User, other_user: User
) -> None:
    song = add_song(user=user)

    for public_id in (uuid4(), song.public_id):
        with Session(engine) as session, pytest.raises(NotFound):
            cancel_song(session, other_user, public_id)

    with Session(engine) as session:
        assert session.get_one(Song, song.id).state is SongState.WORKING


def test_the_cost_of_a_deleted_song_still_counts(user: User) -> None:
    song = add_ready_song(user)
    cost = Decimal("0.0750")
    work = save(
        Work(
            song_id=song.id,
            kind=WorkKind.MUSIC,
            asked_at=song.created_at,
            service="sample",
            model="music-1",
            cost=cost,
        )
    )
    save(Like(user_id=user.id, song_id=song.id))

    with Session(engine) as session, session.begin():
        session.execute(sa.delete(Song).where(Song.id == song.id))

    with Session(engine) as session:
        assert session.get_one(Work, work.id).song_id is None
        assert session.scalars(sa.select(Like)).all() == []
        assert find_costs_of_this_month(session) == cost
