from pydantic import BaseModel

from app.moods.schemas import SavedMood
from app.songs.cards import SongCard


class Home(BaseModel):
    last_mood: SavedMood | None

    made_for_you: list[SongCard]
    from_people_you_follow: list[SongCard]
    recently_played: list[SongCard]
    your_songs: list[SongCard]
    popular_songs: list[SongCard]
