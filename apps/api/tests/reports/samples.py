from uuid import UUID

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.notifications.models import Notification
from app.playlists.models import Playlist
from app.reports.models import Report
from app.songs.models import Song
from app.users.models import User
from tests.samples import save

REPORTS = "/api/reports"


def report_song(song: Song) -> dict[str, object]:
    return {"kind": "song", "song_id": str(song.public_id), "reason": "harmful"}


def report_person(person: User) -> dict[str, object]:
    return {"kind": "person", "username": person.username, "reason": "spam"}


def ask_question(words: str) -> dict[str, object]:
    return {"kind": "question", "reason": "other", "words": words}


def add_report(reporter: User, **values: object) -> Report:
    return save(Report(**({"reporter_id": reporter.id, "reason": "harmful", "words": ""} | values)))


def add_song_report(reporter: User, song: Song) -> Report:
    return add_report(reporter, kind="song", song_id=song.id, song_title=song.title)


def add_playlist_report(reporter: User, playlist: Playlist) -> Report:
    return add_report(
        reporter,
        kind="playlist",
        playlist_public_id=playlist.public_id,
        playlist_title=playlist.title,
    )


def find_report(public_id: UUID) -> Report:
    with Session(engine) as session:
        return session.scalars(sa.select(Report).where(Report.public_id == public_id)).one()


def find_news(user: User) -> list[tuple[str, int | None, str | None]]:
    with Session(engine) as session:
        news = session.scalars(
            sa.select(Notification).where(Notification.user_id == user.id).order_by(Notification.id)
        )

        return [(entry.kind.value, entry.song_id, entry.playlist_title) for entry in news]
