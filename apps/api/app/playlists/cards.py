from collections.abc import Collection, Sequence
from dataclasses import asdict, dataclass, field
from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.errors import NotFound
from app.playlists.contents import (
    is_own_playlist,
    is_shown_in_playlist,
    select_songs_of_playlists,
)
from app.playlists.models import Playlist, PlaylistSave, PlaylistSong
from app.playlists.schemas import PlaylistCard, PlaylistDetails, PlaylistEntry
from app.songs.cards import CoverSong, make_song_cards
from app.songs.models import Song
from app.songs.schemas import Genre, Visibility
from app.users.models import User
from app.users.schemas import Maker
from app.users.service import find_makers, make_maker

SONGS_ON_A_COVER = 4


@dataclass(frozen=True)
class PlaylistContents:
    song_count: int
    length_ms: int
    covers: list[CoverSong] = field(default_factory=list)


def is_free_to_show() -> sa.ColumnElement[bool]:
    return sa.and_(Playlist.hidden_at.is_(None), User.block_reason.is_(None))


def select_playlists_with_maker() -> sa.Select[Playlist]:
    return (
        sa.select(Playlist)
        .join(User, User.id == Playlist.user_id)
        .where(Playlist.deleted_at.is_(None))
    )


def select_listed_playlists(viewer: User | None) -> sa.Select[Playlist]:
    is_listed = sa.or_(is_own_playlist(viewer), Playlist.visibility == Visibility.PUBLIC)

    return select_playlists_with_maker().where(is_listed, is_free_to_show())


def select_playlists_of_person(viewer: User | None, person: User) -> sa.Select[Playlist]:
    return select_listed_playlists(viewer).where(Playlist.user_id == person.id)


def select_visible_playlists(viewer: User | None) -> sa.Select[Playlist]:
    is_shared = Playlist.visibility.in_([Visibility.UNLISTED, Visibility.PUBLIC])

    return select_playlists_with_maker().where(
        sa.or_(is_own_playlist(viewer), sa.and_(is_shared, is_free_to_show()))
    )


def find_visible_playlist(session: Session, viewer: User | None, public_id: UUID) -> Playlist:
    playlist = session.scalar(
        select_visible_playlists(viewer).where(Playlist.public_id == public_id)
    )

    if playlist is None:
        raise NotFound

    return playlist


def find_saved_playlists(
    session: Session, viewer: User | None, playlist_ids: Collection[int]
) -> set[int]:
    if viewer is None:
        return set()

    return set(
        session.scalars(
            sa.select(PlaylistSave.playlist_id).where(
                PlaylistSave.user_id == viewer.id, PlaylistSave.playlist_id.in_(playlist_ids)
            )
        )
    )


def select_first_songs(
    playlist_ids: Collection[int], viewer: User | None
) -> sa.Select[int, int, int, UUID, Genre | None, float, float, float]:
    in_playlist = PlaylistSong.playlist_id
    place = sa.func.row_number().over(partition_by=in_playlist, order_by=PlaylistSong.position)

    songs = (
        select_songs_of_playlists(playlist_ids, viewer)
        .with_only_columns(
            in_playlist,
            place.label("place"),
            sa.func.count().over(partition_by=in_playlist).label("song_count"),
            sa.func.sum(Song.real_length_ms).over(partition_by=in_playlist).label("length_ms"),
            Song.public_id,
            Song.genre,
            Song.valence,
            Song.texture,
            Song.energy,
            maintain_column_froms=True,
        )
        .subquery()
        .c
    )

    return (
        sa.select(
            songs.playlist_id,
            songs.song_count,
            songs.length_ms,
            songs.public_id,
            songs.genre,
            songs.valence,
            songs.texture,
            songs.energy,
        )
        .where(songs.place <= SONGS_ON_A_COVER)
        .order_by(songs.place)
    )


def find_contents(
    session: Session, playlist_ids: Collection[int], viewer: User | None
) -> dict[int, PlaylistContents]:
    found: dict[int, PlaylistContents] = {}

    for song in session.execute(select_first_songs(playlist_ids, viewer)):
        playlist_id, song_count, length_ms, public_id, genre, valence, texture, energy = song

        contents = found.setdefault(playlist_id, PlaylistContents(song_count, length_ms))

        contents.covers.append(
            CoverSong.model_validate(
                {
                    "id": public_id,
                    "genre": genre,
                    "valence": valence,
                    "texture": texture,
                    "energy": energy,
                }
            )
        )

    return found


def make_playlist_cards(
    session: Session, playlists: Sequence[Playlist], viewer: User | None
) -> list[PlaylistCard]:
    playlist_ids = {playlist.id for playlist in playlists}

    makers = find_makers(session, {playlist.user_id for playlist in playlists})
    saved_playlists = find_saved_playlists(session, viewer, playlist_ids)
    contents = find_contents(session, playlist_ids, viewer)
    without_songs = PlaylistContents(song_count=0, length_ms=0)

    return [
        PlaylistCard(
            id=playlist.public_id,
            title=playlist.title,
            maker=makers[playlist.user_id],
            visibility=playlist.visibility,
            is_mine=viewer is not None and playlist.user_id == viewer.id,
            is_saved=playlist.id in saved_playlists,
            **asdict(contents.get(playlist.id, without_songs)),
        )
        for playlist in playlists
    ]


def make_entries(session: Session, playlist: Playlist, viewer: User | None) -> list[PlaylistEntry]:
    song_ids = session.scalars(
        sa.select(Song.public_id)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .join(Playlist, Playlist.id == PlaylistSong.playlist_id)
        .where(PlaylistSong.playlist_id == playlist.id, is_shown_in_playlist(viewer))
        .order_by(PlaylistSong.position)
    )

    visible_songs = session.scalars(select_songs_of_playlists([playlist.id], viewer)).all()
    cards = {card.id: card for card in make_song_cards(session, visible_songs, viewer)}

    return [PlaylistEntry(song_id=song_id, song=cards.get(song_id)) for song_id in song_ids]


def find_first_maker(session: Session, playlist: Playlist) -> Maker | None:
    first_maker = session.scalar(
        sa.select(User).where(User.id == playlist.first_maker_id, User.block_reason.is_(None))
    )

    return None if first_maker is None else make_maker(first_maker)


def make_playlist_details(
    session: Session, playlist: Playlist, viewer: User | None
) -> PlaylistDetails:
    [card] = make_playlist_cards(session, [playlist], viewer)

    return PlaylistDetails(
        **dict(card),
        description=playlist.description,
        entries=make_entries(session, playlist, viewer),
        first_maker=find_first_maker(session, playlist),
    )
