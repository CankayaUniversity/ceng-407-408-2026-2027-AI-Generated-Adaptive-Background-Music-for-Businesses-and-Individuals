from collections.abc import Sequence
from datetime import timedelta

from app.moods.models import RoomMood
from app.player.models import Play
from app.playlists.models import Playlist, PlaylistSave, PlaylistSong
from app.songs.models import Like, Song
from app.users.models import Follow, User
from tests.browser.content import CONTENT, make_id
from tests.browser.songs import NOW
from tests.samples import save

LISTENERS = ("kule", "deniz", "liman", "ece", "long")
PLAYS = 160
SAVED_BY_KULE = 4

FOLLOWS = (
    ("deniz", "kule"),
    ("liman", "kule"),
    ("ece", "kule"),
    ("long", "kule"),
    ("kule", "deniz"),
    ("kule", "ece"),
    ("ece", "deniz"),
)


def add_playlists(people: dict[str, User], songs: Sequence[Song]) -> list[Playlist]:
    song_ids = {song.title: song.id for song in songs}
    playlists = []

    for number, sample in enumerate(CONTENT.playlists):
        playlist = save(
            Playlist(
                public_id=make_id(sample.title),
                user_id=people[sample.maker].id,
                title=sample.title,
                description=sample.description,
                visibility=sample.visibility,
                created_at=NOW - timedelta(days=number * 2, hours=3),
            )
        )

        for position, title in enumerate(sample.songs):
            save(PlaylistSong(playlist_id=playlist.id, song_id=song_ids[title], position=position))

        playlists.append(playlist)

    save(PlaylistSave(user_id=people["kule"].id, playlist_id=playlists[SAVED_BY_KULE].id))

    return playlists


def add_likes(people: dict[str, User], songs: Sequence[Song]) -> None:
    for step, key in enumerate(LISTENERS, start=2):
        for number, song in enumerate(songs[step::step]):
            liked_at = NOW - timedelta(hours=number * 5 + step)

            save(Like(user_id=people[key].id, song_id=song.id, created_at=liked_at))


def add_plays(people: dict[str, User], songs: Sequence[Song]) -> None:
    for number in range(PLAYS):
        listener = people[LISTENERS[number * number % len(LISTENERS)]]
        song = songs[number * 7 % len(songs)]
        played_at = NOW - timedelta(minutes=number * 83 + 4)

        save(Play(user_id=listener.id, song_id=song.id, played_at=played_at))


def add_follows(people: dict[str, User]) -> None:
    for follower, followed in FOLLOWS:
        save(Follow(follower_id=people[follower].id, followed_id=people[followed].id))


def add_moods(person: User) -> None:
    for number, sample in enumerate(CONTENT.moods_of_kule):
        valence, texture, energy = sample.mood

        save(
            RoomMood(
                public_id=make_id(sample.summary),
                user_id=person.id,
                source=sample.source,
                place=sample.place,
                name=sample.name,
                summary=sample.summary,
                tags=sample.tags,
                activity=sample.activity,
                valence=valence,
                texture=texture,
                energy=energy,
                created_at=NOW - timedelta(days=number * 2, hours=2),
            )
        )
