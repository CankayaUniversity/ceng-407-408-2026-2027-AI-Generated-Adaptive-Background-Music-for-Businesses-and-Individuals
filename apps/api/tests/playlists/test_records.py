import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import engine
from app.playlists.models import Playlist, PlaylistSave, PlaylistSong
from app.playlists.schemas import MOST_SONGS
from app.songs.models import Song
from app.users.models import User
from tests.playlists.samples import add_playlist, list_songs
from tests.samples import add_ready_song, save


def test_a_new_playlist_is_private(user: User) -> None:
    playlist = add_playlist(user)

    assert playlist.visibility == "private"
    assert playlist.created_at.tzinfo is not None
    assert (playlist.hidden_at, playlist.deleted_at) == (None, None)


def test_the_database_refuses_the_same_song_two_times(user: User) -> None:
    song = add_ready_song(user)

    with pytest.raises(IntegrityError):
        add_playlist(user, song, song)


def test_the_database_refuses_two_songs_at_one_place(user: User) -> None:
    playlist = add_playlist(user, add_ready_song(user))
    second = add_ready_song(user)

    with pytest.raises(IntegrityError):
        save(PlaylistSong(playlist_id=playlist.id, song_id=second.id, position=0))


@pytest.mark.parametrize("position", [-1, MOST_SONGS])
def test_the_database_refuses_a_place_after_the_last_one(position: int, user: User) -> None:
    playlist = add_playlist(user)
    song = add_ready_song(user)

    with pytest.raises(IntegrityError):
        save(PlaylistSong(playlist_id=playlist.id, song_id=song.id, position=position))


def test_a_deleted_song_leaves_the_playlist(user: User) -> None:
    first, second = (add_ready_song(user, title=title) for title in ("First", "Second"))
    playlist = add_playlist(user, first, second)

    with engine.begin() as connection:
        connection.execute(sa.delete(Song).where(Song.id == first.id))

    assert list_songs(playlist) == ["Second"]


def test_a_playlist_goes_away_with_its_maker_and_a_copy_stays(user: User, other_user: User) -> None:
    original = add_playlist(user, add_ready_song(other_user))
    save(PlaylistSave(user_id=other_user.id, playlist_id=original.id))
    copy = add_playlist(other_user, first_maker_id=user.id)

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == user.id))

    with Session(engine) as session:
        [left] = session.scalars(sa.select(Playlist))

        assert (left.id, left.first_maker_id) == (copy.id, None)
        assert session.scalars(sa.select(PlaylistSave)).all() == []
        assert session.scalars(sa.select(PlaylistSong)).all() == []
