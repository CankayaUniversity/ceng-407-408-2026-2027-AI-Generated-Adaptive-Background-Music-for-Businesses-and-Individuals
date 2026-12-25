import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.language import TEXTS
from app.songs.models import Song
from app.songs.schemas import Genre
from app.users.models import User

type SearchedText = sa.SQLColumnExpression[str] | sa.SQLColumnExpression[str | None]


def make_search_form(session: Session, words: str) -> str:
    return session.scalars(sa.select(sa.func.search_form(words, type_=sa.String))).one()


def has(text: SearchedText, words: str) -> sa.ColumnElement[bool]:
    return sa.func.strpos(text, words) > 0


def rank(text: SearchedText, words: str) -> sa.ColumnElement[int]:
    best_first = [
        text == words,
        sa.func.strpos(text, words) == 1,
        has(text, f" {words}"),
        has(text, words),
    ]

    return sa.case(*[(match, place) for place, match in enumerate(best_first)])


def select_genres(words: str) -> sa.Select[str]:
    names = {(genre.value, genre.value.replace("_", "")) for genre in Genre} | {
        (slug, name) for texts in TEXTS.values() for slug, name in texts["genres"].items()
    }

    genres = sa.values(
        sa.column("slug", sa.String), sa.column("name", sa.String), name="genre_names"
    ).data(sorted(names))

    return sa.select(genres.c.slug).where(has(sa.func.search_form(genres.c.name), words))


def is_about(words: str) -> sa.ColumnElement[bool]:
    return sa.or_(
        has(Song.search_title, words),
        has(Song.search_tags, words),
        has(User.search_name, words),
        has(User.username, words),
        Song.genre.in_(select_genres(words)),
    )
