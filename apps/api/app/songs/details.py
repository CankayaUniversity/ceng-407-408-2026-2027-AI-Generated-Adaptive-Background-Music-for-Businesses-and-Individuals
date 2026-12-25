from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.cards import SongCard, make_song_cards
from app.songs.models import Like, Song
from app.users.models import User


class SongDetails(SongCard):
    description: str
    tags: list[str]
    tempo: int
    instrumental: bool
    play_count: int
    like_count: int
    made_at: datetime


def make_song_details(session: Session, song: Song, viewer: User | None) -> SongDetails:
    [card] = make_song_cards(session, [song], viewer)
    likes = sa.select(sa.func.count()).where(Like.song_id == song.id)

    return SongDetails.model_validate(
        card.model_dump()
        | {
            "description": song.description,
            "tags": song.sound_tags,
            "tempo": song.tempo,
            "instrumental": song.instrumental,
            "play_count": song.play_count,
            "like_count": session.scalars(likes).one(),
            "made_at": song.ended_at,
        }
    )
