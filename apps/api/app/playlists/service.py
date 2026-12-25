from datetime import UTC, datetime, timedelta
from http import HTTPStatus
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import AppError, NotFound
from app.notifications.schemas import NotificationKind
from app.notifications.service import notify_once_a_day
from app.playlists.cards import (
    find_visible_playlist,
    make_playlist_details,
)
from app.playlists.contents import (
    find_songs_in_playlist,
    find_songs_to_add,
    find_visible_songs_in_playlist,
    has_private_songs,
    share_private_songs,
    write_songs,
)
from app.playlists.models import Playlist
from app.playlists.schemas import (
    AddedSongs,
    ChangedPlaylist,
    NewPlaylist,
    PlaylistDetails,
    PlaylistSongs,
)
from app.songs.schemas import Visibility
from app.users.models import User

TIME_TO_RESTORE = timedelta(days=1)


class PlaylistHasPrivateSongs(AppError):
    status = HTTPStatus.CONFLICT
    code = "playlist_has_private_songs"


def lock_playlist(
    session: Session, user: User, public_id: UUID, condition: sa.ColumnElement[bool]
) -> Playlist:
    playlist = session.scalar(
        sa.select(Playlist)
        .where(Playlist.user_id == user.id, Playlist.public_id == public_id, condition)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if playlist is None:
        raise NotFound

    return playlist


def lock_own_playlist(session: Session, user: User, public_id: UUID) -> Playlist:
    return lock_playlist(session, user, public_id, Playlist.deleted_at.is_(None))


def create_playlist(session: Session, user: User, new_playlist: NewPlaylist) -> PlaylistDetails:
    songs = find_songs_to_add(session, user, new_playlist.song_ids)

    playlist = Playlist(
        user_id=user.id, title=new_playlist.title, description=new_playlist.description
    )

    session.add(playlist)
    session.flush()

    write_songs(session, playlist, [songs[song_id] for song_id in new_playlist.song_ids])

    session.commit()

    return make_playlist_details(session, playlist, user)


def show_playlist(session: Session, viewer: User | None, public_id: UUID) -> PlaylistDetails:
    playlist = find_visible_playlist(session, viewer, public_id)

    return make_playlist_details(session, playlist, viewer)


def change_visibility(
    session: Session, playlist: Playlist, visibility: Visibility, *, shares_private_songs: bool
) -> None:
    if visibility is not Visibility.PRIVATE:
        if shares_private_songs:
            share_private_songs(session, playlist, visibility)
        elif visibility is not playlist.visibility and has_private_songs(session, playlist):
            raise PlaylistHasPrivateSongs

    playlist.visibility = visibility


def change_playlist(
    session: Session, user: User, public_id: UUID, changes: ChangedPlaylist
) -> PlaylistDetails:
    playlist = lock_own_playlist(session, user, public_id)

    if changes.title is not None:
        playlist.title = changes.title

    if changes.description is not None:
        playlist.description = changes.description

    if changes.visibility is not None:
        change_visibility(
            session,
            playlist,
            changes.visibility,
            shares_private_songs=changes.shares_private_songs,
        )

    session.commit()

    return make_playlist_details(session, playlist, user)


def mark_as_deleted(session: Session, user: User, public_id: UUID) -> None:
    playlist = lock_own_playlist(session, user, public_id)

    playlist.deleted_at = datetime.now(UTC)

    session.commit()


def bring_back(session: Session, user: User, public_id: UUID) -> None:
    can_come_back = sa.or_(
        Playlist.deleted_at.is_(None), Playlist.deleted_at > datetime.now(UTC) - TIME_TO_RESTORE
    )

    playlist = lock_playlist(session, user, public_id, can_come_back)

    playlist.deleted_at = None

    session.commit()


def remove_old_playlists(session: Session) -> None:
    session.execute(
        sa.delete(Playlist).where(Playlist.deleted_at <= datetime.now(UTC) - TIME_TO_RESTORE)
    )

    session.commit()


def add_songs(session: Session, user: User, public_id: UUID, chosen: PlaylistSongs) -> AddedSongs:
    playlist = lock_own_playlist(session, user, public_id)

    present = find_songs_in_playlist(session, playlist)
    new_ids = [song_id for song_id in chosen.song_ids if song_id not in present]
    new_songs = find_songs_to_add(session, user, new_ids)

    write_songs(
        session, playlist, [*present.values(), *(new_songs[song_id] for song_id in new_ids)]
    )

    session.commit()

    return AddedSongs(added=len(new_ids), already_there=len(chosen.song_ids) - len(new_ids))


def replace_songs(
    session: Session, user: User, public_id: UUID, chosen: PlaylistSongs
) -> PlaylistDetails:
    playlist = lock_own_playlist(session, user, public_id)

    present = find_songs_in_playlist(session, playlist)
    new_ids = [song_id for song_id in chosen.song_ids if song_id not in present]
    songs = present | find_songs_to_add(session, user, new_ids)

    write_songs(session, playlist, [songs[song_id] for song_id in chosen.song_ids])

    session.commit()

    return make_playlist_details(session, playlist, user)


def make_copy(session: Session, user: User, public_id: UUID) -> PlaylistDetails:
    original = find_visible_playlist(session, user, public_id)
    songs = find_visible_songs_in_playlist(session, original, user)

    copy = Playlist(
        user_id=user.id,
        first_maker_id=original.first_maker_id or original.user_id,
        title=original.title,
        description=original.description,
    )

    session.add(copy)
    session.flush()

    write_songs(session, copy, list(songs.values()))

    if original.user_id != user.id:
        notify_once_a_day(
            session,
            original.user_id,
            NotificationKind.PLAYLIST_COPIED,
            person_id=user.id,
            playlist_public_id=original.public_id,
            playlist_title=original.title,
        )

    session.commit()

    return make_playlist_details(session, copy, user)
