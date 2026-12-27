from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.cards import SongCard, make_song_cards
from app.songs.models import Like, Song
from app.users.models import User


class SongSummary(SongCard):
    play_count: int
    made_at: datetime


def summarize_song(card: SongCard, song: Song) -> SongSummary:
    return SongSummary.model_validate(
        card.model_dump() | {"play_count": song.play_count, "made_at": song.ended_at}
    )


class SongDetails(SongSummary):
    description: str
    tags: list[str]
    tempo: int
    instrumental: bool
    like_count: int


def make_song_details(session: Session, song: Song, viewer: User | None) -> SongDetails:
    [card] = make_song_cards(session, [song], viewer)
    likes = sa.select(sa.func.count()).where(Like.song_id == song.id)

    return SongDetails.model_validate(
        summarize_song(card, song).model_dump()
        | {
            "description": song.description,
            "tags": song.sound_tags,
            "tempo": song.tempo,
            "instrumental": song.instrumental,
            "like_count": session.scalars(likes).one(),
        }
    )
