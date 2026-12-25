import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.core.database import engine
from app.search.matches import make_search_form
from app.songs.models import Song
from app.users.models import User
from tests.samples import add_ready_song, change_user


@pytest.mark.parametrize(
    ("words", "search_form"),
    [
        ("\N{LATIN SMALL LETTER DOTLESS I}ş\N{LATIN SMALL LETTER DOTLESS I}k", "isik"),
        ("IŞIK", "isik"),
        ("isik", "isik"),
        ("İstanbul", "istanbul"),
        ("i\N{COMBINING DOT ABOVE}stanbul", "istanbul"),
        ("Çiğ Köfte Ünü", "cig kofte unu"),
        ("rüzgâr", "ruzgar"),
        ("ДОМ", "дом"),
        ("100% _pure_", "100% _pure_"),
        ("\N{COMBINING DOT ABOVE}", ""),
    ],
)
def test_words_have_one_form_without_marks_and_capital_letters(
    words: str, search_form: str
) -> None:
    with Session(engine) as session:
        assert make_search_form(session, words) == search_form


def test_the_saved_forms_follow_each_change(user: User) -> None:
    song = add_ready_song(
        user, title="Iş\N{LATIN SMALL LETTER DOTLESS I}k", sound_tags=["Soğuk", "ÇELLO"]
    )

    with engine.begin() as connection:
        read_forms = sa.select(Song.search_title, Song.search_tags).where(Song.id == song.id)

        assert connection.execute(read_forms).one() == ("isik", "soguk\ncello")

        connection.execute(sa.update(Song).values(title="Gölge"))

        assert connection.scalar(read_forms) == "golge"

    change_user(user, name="Şule Çiçek")

    with engine.connect() as connection:
        assert connection.scalar(sa.select(User.search_name)) == "sule cicek"
