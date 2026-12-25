from datetime import timedelta

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.limits import Limit, count_attempt
from app.playlists.cards import make_playlist_cards, select_listed_playlists
from app.playlists.models import Playlist
from app.playlists.schemas import PlaylistCard
from app.search.matches import has, is_about, make_search_form, rank
from app.search.popular import find_popular_people, find_popular_playlists, find_popular_songs
from app.search.schemas import Explore, SearchResults
from app.songs.cards import SongCard, make_song_cards, select_listed_songs
from app.songs.models import Song
from app.songs.schemas import Genre
from app.users.models import User
from app.users.people import make_person_cards, select_people
from app.users.schemas import PersonCard

SEARCHES = Limit(name="search", attempts=60, period=timedelta(minutes=1))
ROWS_OF_EACH_KIND = 20


def find_songs(session: Session, viewer: User, words: str) -> list[SongCard]:
    best_first = (
        select_listed_songs(viewer)
        .where(is_about(words))
        .order_by(rank(Song.search_title, words), Song.play_count.desc(), Song.id.desc())
        .limit(ROWS_OF_EACH_KIND)
    )

    return make_song_cards(session, session.scalars(best_first).all(), viewer)


def find_playlists(session: Session, viewer: User, words: str) -> list[PlaylistCard]:
    is_found = sa.or_(
        has(Playlist.search_title, words), has(User.search_name, words), has(User.username, words)
    )

    best_first = (
        select_listed_playlists(viewer)
        .where(is_found)
        .order_by(rank(Playlist.search_title, words), Playlist.id.desc())
        .limit(ROWS_OF_EACH_KIND)
    )

    return make_playlist_cards(session, session.scalars(best_first).all(), viewer)


def find_people(session: Session, viewer: User, words: str) -> list[PersonCard]:
    place = sa.func.least(rank(User.search_name, words), rank(User.username, words))

    best_first = (
        select_people()
        .where(place.is_not(None))
        .order_by(place, User.search_name, User.id)
        .limit(ROWS_OF_EACH_KIND)
    )

    return make_person_cards(session, session.scalars(best_first).all(), viewer)


def find_all(session: Session, viewer: User, words: str) -> SearchResults:
    count_attempt(SEARCHES, str(viewer.public_id))

    search_form = make_search_form(session, words)

    if search_form == "":
        return SearchResults(songs=[], playlists=[], people=[])

    return SearchResults(
        songs=find_songs(session, viewer, search_form),
        playlists=find_playlists(session, viewer, search_form),
        people=find_people(session, viewer, search_form),
    )


def explore(session: Session, viewer: User, genre: Genre | None) -> Explore:
    return Explore(
        songs=make_song_cards(session, find_popular_songs(session, genre), viewer),
        playlists=make_playlist_cards(session, find_popular_playlists(session), viewer),
        people=make_person_cards(session, find_popular_people(session), viewer),
    )
