from datetime import datetime

import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.playlists.models import Playlist, PlaylistSong
from app.playlists.schemas import PlaylistDetails
from app.songs.models import Song
from app.users.models import User
from tests.samples import save


def add_playlist(user: User, *songs: Song, **values: object) -> Playlist:
    playlist = save(
        Playlist(**({"user_id": user.id, "title": "Rainy Evening", "description": "Slow"} | values))
    )

    for position, song in enumerate(songs):
        save(PlaylistSong(playlist_id=playlist.id, song_id=song.id, position=position))

    return playlist


def write_ids(*songs: Song) -> dict[str, list[str]]:
    return {"song_ids": [str(song.public_id) for song in songs]}


def find_address(playlist: Playlist) -> str:
    return f"/api/playlists/{playlist.public_id}"


def read_details(client: TestClient, playlist: Playlist) -> PlaylistDetails:
    return PlaylistDetails.model_validate_json(client.get(find_address(playlist)).content)


def list_songs(playlist: Playlist) -> list[str | None]:
    query = (
        sa.select(Song.title)
        .join(PlaylistSong, PlaylistSong.song_id == Song.id)
        .where(PlaylistSong.playlist_id == playlist.id)
        .order_by(PlaylistSong.position)
    )

    with Session(engine) as session:
        return list(session.scalars(query))


def change_playlist(playlist: Playlist, **values: datetime | str | None) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(Playlist).where(Playlist.id == playlist.id).values(values))
