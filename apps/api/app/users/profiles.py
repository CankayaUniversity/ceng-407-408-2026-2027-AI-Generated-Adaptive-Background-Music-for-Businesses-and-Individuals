import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import count_rows
from app.core.pages import Page, read_page
from app.playlists.cards import select_playlists_of_person
from app.songs.cards import SongCard, make_song_cards, select_listed_songs
from app.songs.models import Song
from app.songs.schemas import Genre
from app.users.follows import select_followed_people, select_followers
from app.users.models import User
from app.users.people import find_person, make_person_cards
from app.users.schemas import Profile


def select_songs_of_person(viewer: User | None, person: User) -> sa.Select[Song]:
    return select_listed_songs(viewer).where(Song.user_id == person.id)


def read_profile_of(session: Session, viewer: User | None, username: str) -> Profile:
    person = find_person(session, username)
    [card] = make_person_cards(session, [person], viewer)

    return Profile(
        **card.model_dump(),
        bio=person.bio,
        favourite_genres=[Genre(style.slug) for style in person.styles if style.slug in Genre],
        song_count=count_rows(session, select_songs_of_person(viewer, person)),
        playlist_count=count_rows(session, select_playlists_of_person(viewer, person)),
        follower_count=count_rows(session, select_followers(person)),
        following_count=count_rows(session, select_followed_people(person)),
    )


def read_songs_of_person(
    session: Session, viewer: User | None, username: str, cursor: str | None
) -> Page[SongCard]:
    query = select_songs_of_person(viewer, find_person(session, username))

    return read_page(
        session,
        query,
        (Song.created_at, Song.id),
        cursor,
        lambda songs: make_song_cards(session, songs, viewer),
    )
