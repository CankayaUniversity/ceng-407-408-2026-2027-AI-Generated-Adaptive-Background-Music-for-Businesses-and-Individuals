from uuid import UUID

from sqlalchemy.orm import Session

from app.moods.schemas import Scores
from app.songs.cards import SongCard, find_visible_song, make_song_cards, select_listed_songs
from app.songs.models import Song
from app.suggestions.ranking import select_songs_with_best_score
from app.suggestions.similarity import measure_distance, score_songs
from app.suggestions.taste import want_song
from app.users.models import User

ROWS_OF_SUGGESTIONS = 20


def list_similar_songs(session: Session, viewer: User | None, public_id: UUID) -> list[SongCard]:
    song = find_visible_song(session, viewer, public_id)

    songs = select_listed_songs(None).where(Song.id != song.id)
    scores = score_songs(songs, [want_song(song, weight=1)])
    best_songs = select_songs_with_best_score(songs, scores, ROWS_OF_SUGGESTIONS)

    return make_song_cards(session, session.scalars(best_songs).all(), viewer)


def list_closest_songs(session: Session, user: User, mood: Scores) -> list[SongCard]:
    distance = measure_distance(mood.valence, mood.texture, mood.energy)
    closest_first = select_listed_songs(user).order_by(distance, Song.id.desc())

    songs = session.scalars(closest_first.limit(ROWS_OF_SUGGESTIONS)).all()

    return make_song_cards(session, songs, user)
