from collections.abc import Sequence
from datetime import timedelta

import sqlalchemy as sa

from app.admin.models import AdminDoor
from app.auth.models import LoginSession
from app.core.database import engine
from app.core.models import Attempt
from app.core.modules import import_modules
from app.notifications.models import Notification
from app.notifications.schemas import NotificationKind
from app.playlists.models import Playlist
from app.songs.models import Song
from app.users.models import User
from tests.browser.content import CONTENT
from tests.browser.library import add_follows, add_likes, add_moods, add_playlists, add_plays
from tests.browser.people import add_people, ask
from tests.browser.songs import NOW, add_songs, add_songs_with_a_problem
from tests.samples import save, sign_in

LANGUAGE_MODEL = {
    "service": "openai_format",
    "address": "https://example.com/v1",
    "model": "example-1",
    "extra_fields": {},
    "key": "example-key-0000",
}

PROVIDERS = (
    LANGUAGE_MODEL | {"kind": "photo"},
    LANGUAGE_MODEL | {"kind": "text"},
    {
        "kind": "music",
        "service": "elevenlabs",
        "model": "music-1",
        "songs_at_once": 2,
        "key": "example-key-0000",
    },
)

SITE_CHOICES = {
    "sign_up_is_open": False,
    "web_address": "http://localhost:3000",
    "songs_each_day": 10,
    "operator": "Zonedio proje ekibi",
    "contact_email": "iletisim@example.com",
}

KNOWN_DOOR = "door0for0samples"

NEWS_THAT_WAS_READ = 3
REPORTED_SONG = 33


def set_up_the_app(admin: User) -> None:
    client = sign_in(admin)

    for provider in PROVIDERS:
        ask(client, "PUT", "/admin/providers", provider)

    ask(client, "PUT", "/admin/budget", {"monthly_budget": "50"})
    ask(client, "PUT", "/admin/site", SITE_CHOICES)


def open_known_door() -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(AdminDoor).values(word=KNOWN_DOOR))


def add_notifications(
    people: dict[str, User], ready: Song, failed: Song, playlist: Playlist
) -> None:
    copied: dict[str, object] = {
        "person_id": people["ece"].id,
        "playlist_public_id": playlist.public_id,
        "playlist_title": playlist.title,
    }

    news: tuple[tuple[NotificationKind, dict[str, object]], ...] = (
        (NotificationKind.SONG_READY, {"song_id": ready.id, "song_title": ready.title}),
        (NotificationKind.NEW_FOLLOWER, {"person_id": people["long"].id}),
        (NotificationKind.SONG_FAILED, {"song_id": failed.id, "song_title": failed.title}),
        (NotificationKind.PLAYLIST_COPIED, copied),
        (NotificationKind.NEW_FOLLOWER, {"person_id": people["deniz"].id}),
    )

    for number, (kind, links) in enumerate(news):
        save(
            Notification(
                user_id=people["kule"].id,
                kind=kind,
                is_read=number >= NEWS_THAT_WAS_READ,
                created_at=NOW - timedelta(hours=number * 9 + 1),
                **links,
            )
        )


def add_reports(people: dict[str, User], songs: Sequence[Song]) -> None:
    complaint = {
        "kind": "song",
        "song_id": str(songs[REPORTED_SONG].public_id),
        "reason": "copyright",
        "words": CONTENT.complaint,
    }

    question = {"kind": "question", "reason": "other", "words": CONTENT.question}

    ask(sign_in(people["ece"]), "POST", "/reports", complaint)
    ask(sign_in(people["deniz"]), "POST", "/reports", question)


def forget_the_visits() -> None:
    with engine.begin() as connection:
        connection.execute(sa.delete(LoginSession))
        connection.execute(sa.delete(Attempt))


def fill_the_app() -> None:
    import_modules("models.py")

    people = add_people()

    set_up_the_app(people["ada"])
    open_known_door()

    songs = add_songs(people)
    playlists = add_playlists(people, songs)
    failed = add_songs_with_a_problem(people["kule"])

    add_likes(people, songs)
    add_plays(people, songs)
    add_follows(people)
    add_moods(people["kule"])
    add_notifications(people, songs[0], failed, playlists[0])
    add_reports(people, songs)

    forget_the_visits()


if __name__ == "__main__":
    fill_the_app()
