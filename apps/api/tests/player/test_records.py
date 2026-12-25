import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import Base, engine
from app.player.models import Play
from app.songs.models import Song
from app.users.models import User
from tests.samples import add_ready_song, save


def count_plays() -> int:
    with Session(engine) as session:
        return session.scalars(sa.select(sa.func.count()).select_from(Play)).one()


def test_the_same_song_can_be_played_many_times(user: User, other_user: User) -> None:
    song = add_ready_song(other_user)

    first, second = (save(Play(user_id=user.id, song_id=song.id)) for _ in range(2))

    assert first.public_id != second.public_id
    assert first.played_at.tzinfo is not None
    assert count_plays() == 2


@pytest.mark.parametrize("removed", [User, Song])
def test_a_play_goes_away_with_its_user_or_its_song(
    removed: type[Base], user: User, other_user: User
) -> None:
    song = add_ready_song(other_user)
    save(Play(user_id=user.id, song_id=song.id))

    row_id = user.id if removed is User else song.id

    with engine.begin() as connection:
        connection.execute(sa.delete(removed).where(sa.column("id") == row_id))

    assert count_plays() == 0
