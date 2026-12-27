from collections.abc import Iterator
from decimal import Decimal
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from app.core import database

PROJECT_FILE = Path(__file__).parents[1] / "pyproject.toml"
EMPTY_DATABASE = "empty_for_migrations"
LAST_MIGRATION_WITHOUT_USERS = "da21d32aff25"
LAST_MIGRATION_WITHOUT_NAMES_OF_MOODS = "b5b3314e64c8"

ADD_SONG_WITH_WORK = """
    WITH song AS (
        INSERT INTO songs (public_id, request_id, state, valence, texture, energy, wish,
            length_ms, instrumental, title_language)
        VALUES (gen_random_uuid(), gen_random_uuid(), 'working', 0, 0, 0, '', 120000, true, 'tr')
        RETURNING id
    )
    INSERT INTO work (song_id, kind, service, model, cost)
    SELECT id, 'music', 'sample', 'music-1', 0.3 FROM song
"""


ADD_MOOD_AND_PLANS = """
    WITH person AS (
        INSERT INTO users (public_id, email, password_hash, role, name, username, bio, language,
            keeps_history, plays_similar_songs, tells_about_followers, crossfade_seconds,
            allows_photos)
        VALUES (gen_random_uuid(), 'kafe@example.com', '', 'user', 'Kafe', 'kafe', '', :language,
            true, true, true, 0, true)
        RETURNING id
    ), mood AS (
        INSERT INTO moods (public_id, user_id, source, summary, tags, activity, valence, texture,
            energy)
        SELECT gen_random_uuid(), id, 'photo', 'A room.', ARRAY['ince perde', 'warm'], 'quiet',
            0, 0, 0
        FROM person
    )
    INSERT INTO plans (public_id, user_id, state, valence, texture, energy, summary, tags, wish,
        length_ms, instrumental, title_language)
    SELECT gen_random_uuid(), person.id, 'working', 0, 0, 0, plan.summary, plan.tags, '', 120000,
        true, :language
    FROM person, (VALUES ('A room.', ARRAY['ince perde']), (NULL, NULL)) AS plan (summary, tags)
"""


@pytest.fixture
def empty_database(monkeypatch: pytest.MonkeyPatch) -> Iterator[sa.Engine]:
    server = database.engine.execution_options(isolation_level="AUTOCOMMIT")
    drop = sa.text(f"DROP DATABASE IF EXISTS {EMPTY_DATABASE} WITH (FORCE)")

    with server.connect() as connection:
        connection.execute(drop)
        connection.execute(sa.text(f"CREATE DATABASE {EMPTY_DATABASE}"))

    empty = sa.create_engine(database.engine.url.set(database=EMPTY_DATABASE))
    monkeypatch.setattr(database, "engine", empty)

    yield empty

    empty.dispose()

    with server.connect() as connection:
        connection.execute(drop)


def test_an_empty_database_gets_all_migrations_that_the_models_need(
    empty_database: sa.Engine,
) -> None:
    settings = Config(toml_file=PROJECT_FILE)

    command.upgrade(settings, "heads")
    command.check(settings)

    assert sa.inspect(empty_database).has_table("procrastinate_jobs")


def test_the_costs_of_songs_without_a_maker_stay_when_these_songs_go(
    empty_database: sa.Engine,
) -> None:
    settings = Config(toml_file=PROJECT_FILE)

    command.upgrade(settings, LAST_MIGRATION_WITHOUT_USERS)

    with empty_database.begin() as connection:
        connection.execute(sa.text(ADD_SONG_WITH_WORK))

    command.upgrade(settings, "heads")

    with empty_database.connect() as connection:
        work = connection.execute(sa.text("SELECT song_id, cost, error FROM work")).one()
        songs = connection.scalar(sa.text("SELECT count(*) FROM songs"))

    assert tuple(work) == (None, Decimal("0.3"), "interrupted")
    assert songs == 0


@pytest.mark.parametrize(("language", "name"), [("tr", "İnce perde"), ("en", "Ince perde")])
def test_a_saved_mood_gets_its_first_tag_as_a_name(
    empty_database: sa.Engine, language: str, name: str
) -> None:
    settings = Config(toml_file=PROJECT_FILE)

    command.upgrade(settings, LAST_MIGRATION_WITHOUT_NAMES_OF_MOODS)

    with empty_database.begin() as connection:
        connection.execute(sa.text(ADD_MOOD_AND_PLANS), {"language": language})

    command.upgrade(settings, "heads")

    with empty_database.connect() as connection:
        moods = connection.scalars(sa.text("SELECT name FROM moods")).all()
        plans = connection.scalars(sa.text("SELECT mood_name FROM plans ORDER BY summary")).all()

    assert moods == [name]
    assert plans == [name, None]


def test_our_migrations_are_one_line_beside_the_line_of_the_queue() -> None:
    scripts = ScriptDirectory.from_config(Config(toml_file=PROJECT_FILE))

    lines = [sorted(head.branch_labels) for head in scripts.get_revisions("heads")]

    assert sorted(lines) == [["app"], ["procrastinate"]]
