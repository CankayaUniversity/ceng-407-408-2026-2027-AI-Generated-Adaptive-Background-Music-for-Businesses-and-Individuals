"""Sample people, tracks and playlists, written once into an empty database.

All of them are invented and marked is_sample, so the page can say so. Their audio is the
synthesized loop from audio.py.
"""

import json
import sqlite3

from demo.social.audio import SECONDS
from demo.social.db import now

# username, name, kind, venue type, city, genres, bio
PEOPLE = [
    (
        "sample_kahve",
        "Sample Coffee House",
        "business",
        "cafe",
        "Ankara",
        ["Jazz", "Bossa nova"],
        "A sample café account. Slow mornings, warm light.",
    ),
    (
        "sample_studio",
        "Sample Fitness Studio",
        "business",
        "gym",
        "İstanbul",
        ["Electronic", "Funk"],
        "A sample gym account with high-energy sets.",
    ),
    (
        "sample_books",
        "Sample Bookshop",
        "business",
        "shop",
        "İzmir",
        ["Classical", "Ambient"],
        "A sample bookshop that likes quiet afternoons.",
    ),
    (
        "sample_deniz",
        "Deniz (sample)",
        "person",
        "",
        "Ankara",
        ["Lo-fi", "Acoustic"],
        "A sample listener who works late.",
    ),
    (
        "sample_ece",
        "Ece (sample)",
        "person",
        "",
        "Eskişehir",
        ["Indie pop", "Soul"],
        "A sample listener who cooks with music on.",
    ),
]

# id, owner, title, genre, valence, energy, texture, description
TRACKS = [
    ("s01", "sample_kahve", "First Cup", "Jazz", 0.6, -0.3, -0.6, "brushed drums and Rhodes"),
    ("s02", "sample_kahve", "Window Seat", "Bossa nova", 0.5, -0.2, -0.7, "nylon guitar, shaker"),
    ("s03", "sample_kahve", "Closing Time", "Jazz", 0.1, -0.6, -0.5, "slow piano trio"),
    ("s04", "sample_studio", "Warm Up", "Funk", 0.6, 0.5, 0.2, "slap bass, clav"),
    ("s05", "sample_studio", "Last Set", "Electronic", 0.4, 0.9, 0.8, "driving synth bass"),
    ("s06", "sample_books", "Quiet Aisle", "Classical", 0.2, -0.7, -0.9, "felt piano, strings"),
    ("s07", "sample_books", "Rain Outside", "Ambient", -0.3, -0.8, 0.1, "evolving pads"),
    ("s08", "sample_deniz", "Night Desk", "Lo-fi", 0.0, -0.4, 0.3, "dusty beat, soft keys"),
    ("s09", "sample_deniz", "Two Chairs", "Acoustic", 0.3, -0.5, -0.8, "fingerpicked guitar"),
    ("s10", "sample_ece", "Sunday Pan", "Indie pop", 0.8, 0.3, -0.1, "claps and jangly guitar"),
    ("s11", "sample_ece", "Slow Simmer", "Soul", 0.4, -0.1, -0.3, "warm organ, rim clicks"),
    ("s12", "sample_kahve", "Lunch Line", "Jazz", 0.7, 0.4, -0.4, "walking bass, ride"),
]

PLAYLISTS = [
    ("sample_kahve", "Morning at the counter", "Gentle start of the day.", ["s01", "s02", "s03"]),
    ("sample_studio", "Sweat session", "Keeps the tempo up.", ["s04", "s05"]),
    ("sample_books", "Reading corner", "Nothing louder than a page.", ["s06", "s07", "s09"]),
    ("sample_ece", "Kitchen radio", "For cooking slowly.", ["s10", "s11", "s02"]),
]


def seed(conn: sqlite3.Connection) -> None:
    """Add the sample data if it is not there yet."""
    if conn.execute("SELECT 1 FROM users WHERE is_sample = 1").fetchone():
        return
    ids = {}
    for username, name, kind, venue, city, genres, bio in PEOPLE:
        ids[username] = conn.execute(
            "INSERT INTO users (username, name, kind, venue_type, city, genres, bio, is_sample,"
            " created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)",
            (username, name, kind, venue, city, json.dumps(genres), bio, now()),
        ).lastrowid
    for track_id, owner, title, genre, valence, energy, texture, words in TRACKS:
        conn.execute(
            "INSERT INTO tracks (id, owner_id, title, prompt, genre, duration_sec, valence,"
            " energy, texture, audio, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'tone', ?)",
            (
                track_id,
                ids[owner],
                title,
                f"{genre}, {words}, instrumental",
                genre,
                SECONDS,
                valence,
                energy,
                texture,
                now(),
            ),
        )
    for owner, title, description, tracks in PLAYLISTS:
        playlist = conn.execute(
            "INSERT INTO playlists (owner_id, title, description, created_at) VALUES (?, ?, ?, ?)",
            (ids[owner], title, description, now()),
        ).lastrowid
        conn.executemany(
            "INSERT INTO playlist_tracks VALUES (?, ?, ?)",
            [(playlist, track_id, position) for position, track_id in enumerate(tracks)],
        )
