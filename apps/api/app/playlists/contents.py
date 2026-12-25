from collections.abc import Collection, Sequence
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import AppError, NotFound
from app.playlists.models import Playlist, PlaylistSong
from app.playlists.schemas import MOST_SONGS
from app.songs.cards import is_own_song, select_visible_songs
from app.songs.models import Song
from app.songs.schemas import Visibility
from app.users.models import User


class PlaylistFull(AppError):
    status = HTTPStatus.CONFLICT
    code = "playlist_full"


def is_own_playlist(viewer: User | None) -> sa.ColumnElement[bool]:
    return sa.false() if viewer is None else Playlist.user_id == viewer.id


def is_shown_in_playlist(viewer: User | None) -> sa.ColumnElement[bool]:
    needs_its_link = sa.and_(
        Song.visibility == Visibility.UNLISTED,
        Playlist.visibility == Visibility.PUBLIC,
        Song.user_id != Playlist.user_id,
    )

    return sa.or_(~needs_its_link, is_own_song(viewer), is_own_playlist(viewer))


def select_songs_of_playlists(
    playlist_ids: Collection[int], viewer: User | None
) -> sa.Select[Song]:
    return (
        select_visible_songs(viewer)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .join(Playlist, Playlist.id == PlaylistSong.playlist_id)
        .where(PlaylistSong.playlist_id.in_(playlist_ids), is_shown_in_playlist(viewer))
    )


def keep_and_number(session: Session, query: sa.Select[Song]) -> dict[UUID, int]:
    songs = session.execute(
        query.with_only_columns(
            Song.public_id, Song.id, maintain_column_froms=True
        ).with_for_update(read=True, key_share=True, of=Song)
    )

    return dict(songs.all())


def keep_in_order_of_playlist(session: Session, query: sa.Select[Song]) -> dict[UUID, int]:
    songs = session.execute(
        query.with_only_columns(
            PlaylistSong.position, Song.public_id, Song.id, maintain_column_froms=True
        )
        .order_by(Song.id)
        .with_for_update(read=True, key_share=True, of=Song)
    )

    return {public_id: song_id for _, public_id, song_id in sorted(songs)}


def find_songs_in_playlist(session: Session, playlist: Playlist) -> dict[UUID, int]:
    query = (
        sa.select(Song)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .where(PlaylistSong.playlist_id == playlist.id)
    )

    return keep_in_order_of_playlist(session, query)


def find_visible_songs_in_playlist(
    session: Session, playlist: Playlist, viewer: User
) -> dict[UUID, int]:
    return keep_in_order_of_playlist(session, select_songs_of_playlists([playlist.id], viewer))


def find_songs_to_add(session: Session, user: User, song_ids: Collection[UUID]) -> dict[UUID, int]:
    songs = keep_and_number(
        session, select_visible_songs(user).where(Song.public_id.in_(song_ids)).order_by(Song.id)
    )

    if len(songs) < len(song_ids):
        raise NotFound

    return songs


def write_songs(session: Session, playlist: Playlist, songs: Sequence[int]) -> None:
    if len(songs) > MOST_SONGS:
        raise PlaylistFull(values={"most": str(MOST_SONGS)})

    session.execute(sa.delete(PlaylistSong).where(PlaylistSong.playlist_id == playlist.id))

    session.add_all(
        PlaylistSong(playlist_id=playlist.id, song_id=song, position=position)
        for position, song in enumerate(songs)
    )


def select_private_songs(playlist: Playlist) -> sa.Select[int]:
    return (
        sa.select(Song.id)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .where(
            PlaylistSong.playlist_id == playlist.id,
            Song.user_id == playlist.user_id,
            Song.visibility == Visibility.PRIVATE,
        )
    )


def has_private_songs(session: Session, playlist: Playlist) -> bool:
    return bool(session.scalar(sa.select(select_private_songs(playlist).exists())))


def share_private_songs(session: Session, playlist: Playlist, visibility: Visibility) -> None:
    private_songs = session.scalars(
        select_private_songs(playlist).order_by(Song.id).with_for_update(of=Song)
    ).all()

    session.execute(sa.update(Song).where(Song.id.in_(private_songs)).values(visibility=visibility))
