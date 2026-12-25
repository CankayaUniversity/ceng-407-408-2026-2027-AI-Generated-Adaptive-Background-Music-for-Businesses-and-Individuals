from datetime import UTC, datetime, timedelta

from app.player.models import Play
from app.songs.models import Like, Song
from app.songs.schemas import Genre, Visibility
from app.users.models import User
from tests.samples import add_ready_song, add_user, save

CALM_AND_ACOUSTIC = {
    "valence": 0.2,
    "texture": -0.9,
    "energy": -0.8,
    "genre": Genre.FOLK,
    "tempo": 68,
    "sound_tags": ["calm", "guitar", "morning"],
}
LOUD_AND_ELECTRONIC = {
    "valence": 0.5,
    "texture": 0.9,
    "energy": 0.9,
    "genre": Genre.HOUSE,
    "tempo": 126,
    "sound_tags": ["bright", "synth", "party"],
}


def add_public_song(title: str, maker: User | None = None, /, **values: object) -> Song:
    return add_ready_song(
        maker or add_user(), **({"title": title, "visibility": Visibility.PUBLIC} | values)
    )


def like(song: Song, *people: User) -> None:
    for person in people:
        save(Like(user_id=person.id, song_id=song.id))


def play(song: Song, person: User, days_ago: float = 0) -> None:
    played_at = datetime.now(UTC) - timedelta(days=days_ago)

    save(Play(user_id=person.id, song_id=song.id, played_at=played_at))


def read_titles(cards: list[dict[str, object]]) -> list[object]:
    return [card["title"] for card in cards]
