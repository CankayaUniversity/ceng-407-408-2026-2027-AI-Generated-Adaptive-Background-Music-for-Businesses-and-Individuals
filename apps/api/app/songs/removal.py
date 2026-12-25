import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.songs.models import Song, Work, WorkError
from app.songs.work import end_work
from app.users.models import User


def delete_songs_of_person(session: Session, user: User) -> list[str]:
    songs = session.execute(
        sa.select(Song.id, Song.file_name)
        .where(Song.user_id == user.id)
        .order_by(Song.id)
        .with_for_update()
    ).all()

    song_ids = [song.id for song in songs]
    open_work = sa.select(Work).where(Work.user_id == user.id, Work.ended_at.is_(None))

    for work in session.scalars(open_work):
        end_work(work, WorkError.INTERRUPTED)

    session.flush()
    session.execute(sa.delete(Song).where(Song.id.in_(song_ids)))

    return [song.file_name for song in songs if song.file_name is not None]
