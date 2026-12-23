"""SQLite storage for accounts, the library and everything social, in data/social.db.

Demo only: the planned backend (apps/api) keeps this in PostgreSQL. The standard library's sqlite3
needs no server and no new dependency, and data/ is git-ignored.
"""

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime

from demo import store

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL, venue_type TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '', genres TEXT NOT NULL DEFAULT '[]',
    moods TEXT NOT NULL DEFAULT '[]', settings TEXT NOT NULL DEFAULT '{}',
    is_sample INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    title TEXT NOT NULL, prompt TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '',
    genre TEXT NOT NULL DEFAULT '', duration_sec INTEGER NOT NULL,
    valence REAL, energy REAL, texture REAL, audio TEXT NOT NULL,
    public INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks ON DELETE CASCADE,
    created_at TEXT NOT NULL, PRIMARY KEY (user_id, track_id));
CREATE TABLE IF NOT EXISTS playlists (
    id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    public INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS playlist_tracks (
    playlist_id INTEGER NOT NULL REFERENCES playlists ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks ON DELETE CASCADE,
    position INTEGER NOT NULL, PRIMARY KEY (playlist_id, track_id));
CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    followee_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    PRIMARY KEY (follower_id, followee_id));
CREATE TABLE IF NOT EXISTS blocks (
    user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    blocked_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    PRIMARY KEY (user_id, blocked_id));
CREATE TABLE IF NOT EXISTS plays (
    id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    track_id TEXT NOT NULL REFERENCES tracks ON DELETE CASCADE, played_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users ON DELETE CASCADE,
    actor_id INTEGER REFERENCES users ON DELETE CASCADE, text TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '', is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY, reporter_id INTEGER REFERENCES users ON DELETE SET NULL,
    target_type TEXT NOT NULL, target_id TEXT NOT NULL, reason TEXT NOT NULL,
    details TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users ON DELETE SET NULL,
    email TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
"""


def now() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def path():
    # Read store.DATA_DIR on every call, so a test that moves it moves the database too.
    return store.DATA_DIR / "social.db"


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    """A connection that commits on success, rolls back on error and is then closed."""
    store.DATA_DIR.mkdir(parents=True, exist_ok=True)
    # FastAPI may run a request's dependency and its endpoint on different worker threads. Each
    # request has its own connection and uses it one step at a time, so that is safe here.
    conn = sqlite3.connect(path(), check_same_thread=False, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        with conn:
            conn.executescript(SCHEMA)
            yield conn
    finally:
        conn.close()
