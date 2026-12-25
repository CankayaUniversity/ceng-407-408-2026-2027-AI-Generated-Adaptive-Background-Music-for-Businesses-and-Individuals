from collections.abc import Sequence
from datetime import timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.limits import Limit, TooManyAttempts, count_attempt
from app.core.pages import Page, read_page
from app.player import schemas
from app.player.models import Play
from app.songs.cards import find_visible_song, make_song_cards, select_visible_songs
from app.songs.models import Song
from app.users.models import User

PLAYS_OF_A_SONG = Limit(name="plays_of_a_song", attempts=1, period=timedelta(seconds=30))


def was_just_counted(user: User, song: Song) -> bool:
    try:
        count_attempt(PLAYS_OF_A_SONG, f"{user.id} {song.id}")
    except TooManyAttempts:
        return True

    return False


def add_play(session: Session, user: User, new_play: schemas.NewPlay) -> None:
    song = find_visible_song(session, user, new_play.song_id)

    if was_just_counted(user, song):
        return

    session.execute(
        sa.update(Song).where(Song.id == song.id).values(play_count=Song.play_count + 1)
    )

    if user.keeps_history:
        session.add(Play(user_id=user.id, song_id=song.id))

    session.commit()


def show_plays(session: Session, plays: Sequence[Play], user: User) -> list[schemas.Play]:
    songs = session.scalars(sa.select(Song).where(Song.id.in_({play.song_id for play in plays})))
    songs_by_number = {song.id: song for song in songs}

    cards = make_song_cards(session, [songs_by_number[play.song_id] for play in plays], user)

    return [
        schemas.Play(id=play.public_id, played_at=play.played_at, song=card)
        for play, card in zip(plays, cards, strict=True)
    ]


def read_history(session: Session, user: User, cursor: str | None) -> Page[schemas.Play]:
    visible_songs = select_visible_songs(user).with_only_columns(
        Song.id, maintain_column_froms=True
    )

    return read_page(
        session,
        sa.select(Play).where(Play.user_id == user.id, Play.song_id.in_(visible_songs)),
        (Play.played_at, Play.id),
        cursor,
        lambda plays: show_plays(session, plays, user),
    )


def delete_history(session: Session, user: User) -> None:
    session.execute(sa.delete(Play).where(Play.user_id == user.id))

    session.commit()
