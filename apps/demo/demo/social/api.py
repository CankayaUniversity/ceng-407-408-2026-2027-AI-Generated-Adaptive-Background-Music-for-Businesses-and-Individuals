"""The /api/social endpoints: accounts, library, people, history, notifications and settings.

Accounts have no password. Onboarding creates one and sets an HttpOnly cookie, which is enough to
try the pages and is NOT authentication: do not put this demo on a public address.
"""

import json
import re
import secrets
import shutil
import sqlite3
from collections.abc import Iterator
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, StringConstraints

from demo import store
from demo.social import db
from demo.social.audio import tone
from demo.social.lyrics import LYRICS
from demo.social.seed import seed

router = APIRouter(prefix="/api/social")

COOKIE = "demo_session"
DEFAULT_SETTINGS = {
    "privateProfile": False,
    "showHistory": True,
    "emailNews": False,
    "notifyFollowers": True,
}

Username = Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{3,20}$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)]
Words = Annotated[list[Short], Field(max_length=12)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)]


def database() -> Iterator[sqlite3.Connection]:
    with db.connect() as conn:
        seed(conn)
        yield conn


Db = Annotated[sqlite3.Connection, Depends(database)]


def current_user(conn: Db, demo_session: Annotated[str, Cookie()] = "") -> sqlite3.Row:
    row = conn.execute(
        "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?",
        (demo_session,),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail="No account yet; finish onboarding first")
    return row


Me = Annotated[sqlite3.Row, Depends(current_user)]


# ---- shaping rows ----------------------------------------------------------------------------


def person(conn: sqlite3.Connection, user: sqlite3.Row, me: sqlite3.Row) -> dict:
    def count(sql: str) -> int:
        return conn.execute(sql, (user["id"],)).fetchone()[0]

    def exists(table: str, first: str, second: str) -> bool:
        sql = f"SELECT 1 FROM {table} WHERE {first} = ? AND {second} = ?"
        return conn.execute(sql, (me["id"], user["id"])).fetchone() is not None

    return {
        "username": user["username"],
        "name": user["name"],
        "bio": user["bio"],
        "kind": user["kind"],
        "venueType": user["venue_type"],
        "city": user["city"],
        "genres": json.loads(user["genres"]),
        "isSample": bool(user["is_sample"]),
        "isMe": user["id"] == me["id"],
        "isFollowing": exists("follows", "follower_id", "followee_id"),
        "isBlocked": exists("blocks", "user_id", "blocked_id"),
        "followers": count("SELECT count(*) FROM follows WHERE followee_id = ?"),
        "following": count("SELECT count(*) FROM follows WHERE follower_id = ?"),
    }


TRACK_SQL = """
SELECT t.*, u.username AS owner_username, u.name AS owner_name,
       (SELECT count(*) FROM likes l WHERE l.track_id = t.id) AS like_count,
       (SELECT count(*) FROM plays p WHERE p.track_id = t.id) AS play_count,
       EXISTS (SELECT 1 FROM likes l WHERE l.track_id = t.id AND l.user_id = :me) AS liked
FROM tracks t JOIN users u ON u.id = t.owner_id
"""
# Profiles whose songs and playlists this user must not see: the ones they blocked, and private
# profiles they do not follow.
HIDDEN_OWNERS = """SELECT blocked_id FROM blocks WHERE user_id = :me
    UNION SELECT id FROM users WHERE json_extract(settings, '$.privateProfile')
    AND id NOT IN (SELECT followee_id FROM follows WHERE follower_id = :me)"""
# Private songs and hidden owners stay out of every list.
VISIBLE = f"(t.owner_id = :me OR (t.public = 1 AND t.owner_id NOT IN ({HIDDEN_OWNERS})))"


def track(row: sqlite3.Row, me: sqlite3.Row) -> dict:
    mood = None
    if row["valence"] is not None:
        mood = {"valence": row["valence"], "energy": row["energy"], "texture": row["texture"]}
    return {
        "id": row["id"],
        "title": row["title"],
        "prompt": row["prompt"],
        "summary": row["summary"],
        "genre": row["genre"],
        "durationSec": row["duration_sec"],
        "mood": mood,
        "audioUrl": f"/api/social/tracks/{row['id']}/audio",
        "lyrics": [{"at": at, "text": text} for at, text in LYRICS.get(row["id"], [])],
        "owner": {"username": row["owner_username"], "name": row["owner_name"]},
        "isMine": row["owner_id"] == me["id"],
        "isPublic": bool(row["public"]),
        "isLiked": bool(row["liked"]),
        "likes": row["like_count"],
        "plays": row["play_count"],
        "createdAt": row["created_at"],
    }


def tracks_where(
    conn, me, where: str, order: str = "t.created_at DESC, t.id", limit: int = 50, **params
) -> list[dict]:
    sql = f"{TRACK_SQL} WHERE {VISIBLE} AND ({where}) ORDER BY {order} LIMIT {int(limit)}"
    return [track(row, me) for row in conn.execute(sql, {"me": me["id"], **params})]


def playlist(conn, row: sqlite3.Row, me) -> dict:
    owner = conn.execute("SELECT * FROM users WHERE id = ?", (row["owner_id"],)).fetchone()
    songs = tracks_where(
        conn,
        me,
        "t.id IN (SELECT track_id FROM playlist_tracks WHERE playlist_id = :pid)",
        order="(SELECT position FROM playlist_tracks pt WHERE pt.playlist_id = :pid"
        " AND pt.track_id = t.id)",
        limit=200,
        pid=row["id"],
    )
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "isPublic": bool(row["public"]),
        "isMine": row["owner_id"] == me["id"],
        "owner": {"username": owner["username"], "name": owner["name"]},
        "tracks": songs,
    }


def playlists_where(conn, me, where: str, **params) -> list[dict]:
    sql = (
        f"SELECT * FROM playlists t WHERE {VISIBLE} AND ({where})"
        " ORDER BY created_at DESC, id DESC LIMIT 50"
    )
    return [playlist(conn, row, me) for row in conn.execute(sql, {"me": me["id"], **params})]


def people_where(conn, me, where: str, **params) -> list[dict]:
    sql = (
        "SELECT * FROM users WHERE id != :me AND id NOT IN"
        f" (SELECT blocked_id FROM blocks WHERE user_id = :me) AND ({where}) ORDER BY name LIMIT 30"
    )
    return [person(conn, row, me) for row in conn.execute(sql, {"me": me["id"], **params})]


def find_user(conn, username: str) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="There is no such profile")
    return row


def find_track(conn, me, track_id: str) -> dict:
    found = tracks_where(conn, me, "t.id = :id", id=track_id)
    if not found:
        raise HTTPException(status_code=404, detail="There is no such song")
    return found[0]


def own(conn, me, table: str, row_id) -> sqlite3.Row:
    row = conn.execute(f"SELECT * FROM {table} WHERE id = ?", (row_id,)).fetchone()
    if row is None or row["owner_id"] != me["id"]:
        raise HTTPException(status_code=404, detail="Not found among your own items")
    return row


def notify(conn, user_id: int, actor_id: int | None, text: str, link: str = "") -> None:
    conn.execute(
        "INSERT INTO notifications (user_id, actor_id, text, link, created_at)"
        " VALUES (?, ?, ?, ?, ?)",
        (user_id, actor_id, text, link, db.now()),
    )


# ---- account ---------------------------------------------------------------------------------


class Profile(BaseModel):
    name: Name
    username: Username
    bio: Text = ""
    city: Short = ""
    venueType: Short = ""
    genres: Words = []
    moods: Words = []


class Onboarding(Profile):
    kind: Literal["business", "person"]
    follow: list[Username] = Field(default=[], max_length=20)


def account(conn, me) -> dict:
    unread = conn.execute(
        "SELECT count(*) FROM notifications WHERE user_id = ? AND is_read = 0", (me["id"],)
    ).fetchone()[0]
    return {
        **person(conn, me, me),
        "moods": json.loads(me["moods"]),
        "settings": {**DEFAULT_SETTINGS, **json.loads(me["settings"])},
        "unread": unread,
    }


@router.get("/suggestions")
def suggestions(conn: Db) -> list[dict]:
    """Profiles to follow during onboarding, before there is an account."""
    rows = conn.execute("SELECT username, name, bio FROM users WHERE is_sample = 1 ORDER BY name")
    return [dict(row) for row in rows]


@router.post("/onboarding", status_code=201)
def onboarding(body: Onboarding, conn: Db, response: Response) -> dict:
    if conn.execute("SELECT 1 FROM users WHERE username = ?", (body.username,)).fetchone():
        raise HTTPException(status_code=409, detail="That username is taken")
    user_id = conn.execute(
        "INSERT INTO users (username, name, bio, kind, venue_type, city, genres, moods,"
        " created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            body.username,
            body.name,
            body.bio,
            body.kind,
            body.venueType,
            body.city,
            json.dumps(body.genres),
            json.dumps(body.moods),
            db.now(),
        ),
    ).lastrowid
    for username in body.follow:
        conn.execute(
            "INSERT OR IGNORE INTO follows SELECT ?, id FROM users WHERE username = ?",
            (user_id, username),
        )
    notify(conn, user_id, None, "Welcome! Analyze your mood to make your first song.", "/mood")
    fan = conn.execute("SELECT * FROM users WHERE username = 'sample_deniz'").fetchone()
    if fan:
        conn.execute("INSERT OR IGNORE INTO follows VALUES (?, ?)", (fan["id"], user_id))
        notify(
            conn,
            user_id,
            fan["id"],
            f"{fan['name']} started following you",
            f"/u?name={fan['username']}",
        )
    token = secrets.token_urlsafe(32)
    conn.execute("INSERT INTO sessions VALUES (?, ?)", (token, user_id))
    response.set_cookie(COOKIE, token, max_age=60 * 60 * 24 * 90, httponly=True, samesite="lax")
    return account(conn, conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())


@router.get("/me")
def me_(conn: Db, me: Me) -> dict:
    return account(conn, me)


@router.patch("/me")
def edit_me(body: Profile, conn: Db, me: Me) -> dict:
    taken = conn.execute(
        "SELECT 1 FROM users WHERE username = ? AND id != ?", (body.username, me["id"])
    ).fetchone()
    if taken:
        raise HTTPException(status_code=409, detail="That username is taken")
    conn.execute(
        "UPDATE users SET name = ?, username = ?, bio = ?, city = ?, venue_type = ?, genres = ?,"
        " moods = ? WHERE id = ?",
        (
            body.name,
            body.username,
            body.bio,
            body.city,
            body.venueType,
            json.dumps(body.genres),
            json.dumps(body.moods),
            me["id"],
        ),
    )
    return account(conn, conn.execute("SELECT * FROM users WHERE id = ?", (me["id"],)).fetchone())


class Settings(BaseModel):
    privateProfile: bool
    showHistory: bool
    emailNews: bool
    notifyFollowers: bool


@router.put("/me/settings")
def settings(body: Settings, conn: Db, me: Me) -> dict:
    conn.execute("UPDATE users SET settings = ? WHERE id = ?", (body.model_dump_json(), me["id"]))
    return body.model_dump()


@router.get("/me/export")
def export(conn: Db, me: Me, response: Response) -> dict:
    """Everything stored about this account, as a file to download."""

    def rows(sql: str) -> list[dict]:
        return [dict(row) for row in conn.execute(sql, (me["id"],))]

    response.headers["Content-Disposition"] = 'attachment; filename="moodtrack-data.json"'
    return {
        "exportedAt": db.now(),
        "account": account(conn, me),
        "tracks": rows("SELECT * FROM tracks WHERE owner_id = ?"),
        "playlists": rows("SELECT * FROM playlists WHERE owner_id = ?"),
        "playlistTracks": rows(
            "SELECT pt.* FROM playlist_tracks pt JOIN playlists p ON p.id = pt.playlist_id"
            " WHERE p.owner_id = ?"
        ),
        "likes": rows("SELECT track_id, created_at FROM likes WHERE user_id = ?"),
        "history": rows("SELECT track_id, played_at FROM plays WHERE user_id = ?"),
        "following": rows(
            "SELECT u.username FROM follows f JOIN users u ON u.id = f.followee_id"
            " WHERE f.follower_id = ?"
        ),
        "blocked": rows(
            "SELECT u.username FROM blocks b JOIN users u ON u.id = b.blocked_id"
            " WHERE b.user_id = ?"
        ),
        "notifications": rows("SELECT text, created_at FROM notifications WHERE user_id = ?"),
        "reports": rows("SELECT * FROM reports WHERE reporter_id = ?"),
        "messages": rows("SELECT * FROM messages WHERE user_id = ?"),
    }


@router.delete("/me", status_code=204)
def delete_me(conn: Db, me: Me, response: Response) -> None:
    """Delete the account and everything that belongs to it, including its song files."""
    for row in conn.execute("SELECT id, audio FROM tracks WHERE owner_id = ?", (me["id"],)):
        if row["audio"] == "file":
            (library_dir() / f"{row['id']}.mp3").unlink(missing_ok=True)
    conn.execute("DELETE FROM messages WHERE user_id = ?", (me["id"],))
    conn.execute("DELETE FROM reports WHERE reporter_id = ?", (me["id"],))
    conn.execute("DELETE FROM users WHERE id = ?", (me["id"],))
    response.delete_cookie(COOKIE)


@router.post("/logout", status_code=204)
def logout(conn: Db, response: Response, demo_session: Annotated[str, Cookie()] = "") -> None:
    conn.execute("DELETE FROM sessions WHERE token = ?", (demo_session,))
    response.delete_cookie(COOKIE)


# ---- songs -----------------------------------------------------------------------------------


def library_dir():
    return store.DATA_DIR / "library"


class Mood(BaseModel):
    valence: float = Field(ge=-1, le=1)
    energy: float = Field(ge=-1, le=1)
    texture: float = Field(ge=-1, le=1)


class SyncBody(BaseModel):
    moods: dict[str, Mood] = Field(default={}, max_length=100)


@router.post("/sync")
def sync(body: SyncBody, conn: Db, me: Me) -> dict:
    """Take newly generated songs into the caller's library.

    The generator keeps only the newest 5 files, so each new one is copied to data/library/.
    """
    added = 0
    for entry in store.list_tracks():
        if conn.execute("SELECT 1 FROM tracks WHERE id = ?", (entry["id"],)).fetchone():
            continue
        source = store.track_path(entry["id"])
        if source is None:
            continue
        library_dir().mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, library_dir() / f"{entry['id']}.mp3")
        mood = body.moods.get(entry["id"])
        conn.execute(
            "INSERT INTO tracks (id, owner_id, title, prompt, summary, duration_sec, valence,"
            " energy, texture, audio, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'file', ?)",
            (
                entry["id"],
                me["id"],
                entry.get("title") or "Untitled",
                entry.get("prompt", ""),
                entry.get("summary", ""),
                round(entry.get("length_ms", 0) / 1000),
                mood and mood.valence,
                mood and mood.energy,
                mood and mood.texture,
                entry.get("created_at") or db.now(),
            ),
        )
        added += 1
    return {"added": added}


def tone_file(row: sqlite3.Row):
    """The sample loop as a file: FileResponse answers Range requests, which seeking needs."""
    file = store.DATA_DIR / "tones" / f"{row['id']}.wav"
    if not file.is_file():
        file.parent.mkdir(parents=True, exist_ok=True)
        # Written under a unique name first, so a parallel request never reads half a file.
        part = file.with_name(f"{uuid4().hex}.part")
        part.write_bytes(tone(row["id"], row["valence"], row["energy"]))
        part.replace(file)
    return file


@router.get("/tracks/{track_id}/audio")
def audio(track_id: str, conn: Db, me: Me) -> Response:
    find_track(conn, me, track_id)
    row = conn.execute("SELECT * FROM tracks WHERE id = ?", (track_id,)).fetchone()
    if row["audio"] == "tone":
        return FileResponse(tone_file(row), media_type="audio/wav")
    # The id was found in the database, where only generator ids (hex) have a file.
    file = library_dir() / f"{row['id']}.mp3"
    if not file.is_file():
        raise HTTPException(status_code=404, detail="The song file is missing")
    return FileResponse(file, media_type="audio/mpeg")


@router.get("/tracks/{track_id}")
def track_page(track_id: str, conn: Db, me: Me) -> dict:
    found = find_track(conn, me, track_id)
    mine = playlists_where(conn, me, "owner_id = :me")
    return {
        "track": found,
        "more": tracks_where(
            conn,
            me,
            "t.id != :id AND (t.genre = :genre OR u.username = :owner)",
            limit=5,
            id=track_id,
            genre=found["genre"] or "-",
            owner=found["owner"]["username"],
        ),
        "myPlaylists": [
            {
                "id": p["id"],
                "title": p["title"],
                "hasTrack": any(t["id"] == track_id for t in p["tracks"]),
            }
            for p in mine
        ],
    }


@router.put("/tracks/{track_id}/like")
def like(track_id: str, conn: Db, me: Me) -> dict:
    find_track(conn, me, track_id)
    added = conn.execute(
        "INSERT OR IGNORE INTO likes VALUES (?, ?, ?)", (me["id"], track_id, db.now())
    ).rowcount
    owner = conn.execute("SELECT owner_id, title FROM tracks WHERE id = ?", (track_id,)).fetchone()
    if added and owner["owner_id"] != me["id"]:
        notify(
            conn,
            owner["owner_id"],
            me["id"],
            f"{me['name']} liked {owner['title']}",
            f"/track?id={track_id}",
        )
    return find_track(conn, me, track_id)


@router.delete("/tracks/{track_id}/like")
def unlike(track_id: str, conn: Db, me: Me) -> dict:
    conn.execute("DELETE FROM likes WHERE user_id = ? AND track_id = ?", (me["id"], track_id))
    return find_track(conn, me, track_id)


class Visibility(BaseModel):
    isPublic: bool


@router.patch("/tracks/{track_id}")
def set_visibility(track_id: str, body: Visibility, conn: Db, me: Me) -> dict:
    own(conn, me, "tracks", track_id)
    conn.execute("UPDATE tracks SET public = ? WHERE id = ?", (body.isPublic, track_id))
    return find_track(conn, me, track_id)


@router.post("/tracks/{track_id}/play", status_code=204)
def record_play(track_id: str, conn: Db, me: Me) -> None:
    find_track(conn, me, track_id)
    if not json.loads(me["settings"]).get("showHistory", True):
        return
    conn.execute(
        "INSERT INTO plays (user_id, track_id, played_at) VALUES (?, ?, ?)",
        (me["id"], track_id, db.now()),
    )


# ---- playlists -------------------------------------------------------------------------------


class PlaylistBody(BaseModel):
    title: Name
    description: Text = ""
    isPublic: bool = True


@router.post("/playlists", status_code=201)
def new_playlist(body: PlaylistBody, conn: Db, me: Me) -> dict:
    playlist_id = conn.execute(
        "INSERT INTO playlists (owner_id, title, description, public, created_at)"
        " VALUES (?, ?, ?, ?, ?)",
        (me["id"], body.title, body.description, body.isPublic, db.now()),
    ).lastrowid
    return playlist(conn, own(conn, me, "playlists", playlist_id), me)


@router.get("/playlists/{playlist_id}")
def playlist_page(playlist_id: int, conn: Db, me: Me) -> dict:
    found = playlists_where(conn, me, "t.id = :id", id=playlist_id)
    if not found:
        raise HTTPException(status_code=404, detail="There is no such playlist")
    return found[0]


@router.patch("/playlists/{playlist_id}")
def edit_playlist(playlist_id: int, body: PlaylistBody, conn: Db, me: Me) -> dict:
    own(conn, me, "playlists", playlist_id)
    conn.execute(
        "UPDATE playlists SET title = ?, description = ?, public = ? WHERE id = ?",
        (body.title, body.description, body.isPublic, playlist_id),
    )
    return playlist(conn, own(conn, me, "playlists", playlist_id), me)


@router.delete("/playlists/{playlist_id}", status_code=204)
def delete_playlist(playlist_id: int, conn: Db, me: Me) -> None:
    own(conn, me, "playlists", playlist_id)
    conn.execute("DELETE FROM playlists WHERE id = ?", (playlist_id,))


@router.put("/playlists/{playlist_id}/tracks/{track_id}", status_code=204)
def add_to_playlist(playlist_id: int, track_id: str, conn: Db, me: Me) -> None:
    own(conn, me, "playlists", playlist_id)
    find_track(conn, me, track_id)
    conn.execute(
        "INSERT OR IGNORE INTO playlist_tracks SELECT ?, ?, coalesce(max(position) + 1, 0)"
        " FROM playlist_tracks WHERE playlist_id = ?",
        (playlist_id, track_id, playlist_id),
    )


@router.delete("/playlists/{playlist_id}/tracks/{track_id}", status_code=204)
def remove_from_playlist(playlist_id: int, track_id: str, conn: Db, me: Me) -> None:
    own(conn, me, "playlists", playlist_id)
    conn.execute(
        "DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?",
        (playlist_id, track_id),
    )


# ---- pages -----------------------------------------------------------------------------------


@router.get("/home")
def home(conn: Db, me: Me) -> dict:
    genres = json.dumps(json.loads(me["genres"]))
    return {
        "recent": tracks_where(
            conn,
            me,
            "t.id IN (SELECT track_id FROM plays WHERE user_id = :me)",
            order="(SELECT max(id) FROM plays p WHERE p.track_id = t.id AND p.user_id = :me) DESC",
            limit=4,
        ),
        "following": tracks_where(
            conn,
            me,
            "t.owner_id IN (SELECT followee_id FROM follows WHERE follower_id = :me)",
            limit=6,
        ),
        "forYou": tracks_where(
            conn,
            me,
            "t.owner_id != :me AND t.genre IN (SELECT value FROM json_each(:genres))",
            order="like_count DESC, t.created_at DESC",
            limit=6,
            genres=genres,
        ),
        "mine": tracks_where(conn, me, "t.owner_id = :me", limit=6),
    }


@router.get("/search")
def search(conn: Db, me: Me, q: str = "") -> dict:
    term = q.strip()[:60]
    if not term:
        return {"tracks": [], "playlists": [], "people": []}
    like_term = "%" + re.sub(r"([%_\\])", r"\\\1", term) + "%"
    return {
        "tracks": tracks_where(
            conn,
            me,
            "t.title LIKE :q ESCAPE '\\' OR t.genre LIKE :q ESCAPE '\\'"
            " OR t.prompt LIKE :q ESCAPE '\\'",
            limit=20,
            q=like_term,
        ),
        "playlists": playlists_where(
            conn, me, "title LIKE :q ESCAPE '\\' OR description LIKE :q ESCAPE '\\'", q=like_term
        ),
        "people": people_where(
            conn,
            me,
            "name LIKE :q ESCAPE '\\' OR username LIKE :q ESCAPE '\\' OR city LIKE :q ESCAPE '\\'",
            q=like_term,
        ),
    }


@router.get("/explore")
def explore(conn: Db, me: Me, genre: str = "") -> dict:
    genres = [
        row[0]
        for row in conn.execute(
            f"SELECT DISTINCT genre FROM tracks t WHERE genre != '' AND {VISIBLE} ORDER BY genre",
            {"me": me["id"]},
        )
    ]
    return {
        "genres": genres,
        "tracks": tracks_where(
            conn,
            me,
            ":genre = '' OR t.genre = :genre",
            order="like_count DESC, play_count DESC, t.created_at DESC",
            limit=20,
            genre=genre[:40],
        ),
        "playlists": playlists_where(conn, me, "owner_id != :me"),
        "people": people_where(
            conn, me, "id NOT IN (SELECT followee_id FROM follows WHERE follower_id = :me)"
        ),
    }


@router.get("/library")
def library(conn: Db, me: Me) -> dict:
    return {
        "mine": tracks_where(conn, me, "t.owner_id = :me", limit=200),
        "liked": tracks_where(
            conn, me, "t.id IN (SELECT track_id FROM likes WHERE user_id = :me)", limit=200
        ),
        "playlists": playlists_where(conn, me, "owner_id = :me"),
    }


@router.get("/users/{username}")
def profile(username: str, conn: Db, me: Me) -> dict:
    user = find_user(conn, username)
    info = person(conn, user, me)
    private = json.loads(user["settings"]).get("privateProfile", False)
    hidden = not info["isMe"] and ((private and not info["isFollowing"]) or info["isBlocked"])

    def related(mine: str, theirs: str) -> list[dict]:
        return people_where(
            conn, me, f"id IN (SELECT {theirs} FROM follows WHERE {mine} = :uid)", uid=user["id"]
        )

    return {
        "person": info,
        "isHidden": hidden,
        "tracks": [] if hidden else tracks_where(conn, me, "t.owner_id = :uid", uid=user["id"]),
        "playlists": [] if hidden else playlists_where(conn, me, "owner_id = :uid", uid=user["id"]),
        "followers": [] if hidden else related("followee_id", "follower_id"),
        "following": [] if hidden else related("follower_id", "followee_id"),
    }


@router.put("/users/{username}/follow", status_code=204)
def follow(username: str, conn: Db, me: Me) -> None:
    user = find_user(conn, username)
    if user["id"] == me["id"]:
        raise HTTPException(status_code=400, detail="You cannot follow yourself")
    if conn.execute(
        "SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?", (me["id"], user["id"])
    ).fetchone():
        raise HTTPException(status_code=409, detail="Unblock this profile first")
    added = conn.execute(
        "INSERT OR IGNORE INTO follows VALUES (?, ?)", (me["id"], user["id"])
    ).rowcount
    if added and json.loads(user["settings"]).get("notifyFollowers", True):
        notify(
            conn,
            user["id"],
            me["id"],
            f"{me['name']} started following you",
            f"/u?name={me['username']}",
        )


@router.delete("/users/{username}/follow", status_code=204)
def unfollow(username: str, conn: Db, me: Me) -> None:
    user = find_user(conn, username)
    conn.execute(
        "DELETE FROM follows WHERE follower_id = ? AND followee_id = ?", (me["id"], user["id"])
    )


@router.put("/users/{username}/block", status_code=204)
def block(username: str, conn: Db, me: Me) -> None:
    user = find_user(conn, username)
    if user["id"] == me["id"]:
        raise HTTPException(status_code=400, detail="You cannot block yourself")
    conn.execute("INSERT OR IGNORE INTO blocks VALUES (?, ?)", (me["id"], user["id"]))
    conn.execute(
        "DELETE FROM follows WHERE (follower_id = :a AND followee_id = :b)"
        " OR (follower_id = :b AND followee_id = :a)",
        {"a": me["id"], "b": user["id"]},
    )


@router.delete("/users/{username}/block", status_code=204)
def unblock(username: str, conn: Db, me: Me) -> None:
    user = find_user(conn, username)
    conn.execute("DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?", (me["id"], user["id"]))


@router.get("/blocks")
def blocks(conn: Db, me: Me) -> list[dict]:
    rows = conn.execute(
        "SELECT u.username, u.name FROM blocks b JOIN users u ON u.id = b.blocked_id"
        " WHERE b.user_id = ? ORDER BY u.name",
        (me["id"],),
    )
    return [dict(row) for row in rows]


@router.get("/history")
def history(conn: Db, me: Me) -> list[dict]:
    plays = conn.execute(
        "SELECT id, track_id, played_at FROM plays WHERE user_id = ? ORDER BY id DESC LIMIT 100",
        (me["id"],),
    ).fetchall()
    by_id = {
        t["id"]: t
        for t in tracks_where(
            conn, me, "t.id IN (SELECT track_id FROM plays WHERE user_id = :me)", limit=500
        )
    }
    return [
        {"id": p["id"], "playedAt": p["played_at"], "track": by_id[p["track_id"]]}
        for p in plays
        if p["track_id"] in by_id
    ]


@router.delete("/history", status_code=204)
def clear_history(conn: Db, me: Me) -> None:
    conn.execute("DELETE FROM plays WHERE user_id = ?", (me["id"],))


@router.get("/notifications")
def notifications(conn: Db, me: Me) -> list[dict]:
    rows = conn.execute(
        "SELECT id, text, link, is_read, created_at FROM notifications WHERE user_id = ?"
        " AND (actor_id IS NULL OR actor_id NOT IN"
        " (SELECT blocked_id FROM blocks WHERE user_id = ?)) ORDER BY id DESC LIMIT 50",
        (me["id"], me["id"]),
    )
    return [
        {
            "id": r["id"],
            "text": r["text"],
            "link": r["link"],
            "isRead": bool(r["is_read"]),
            "createdAt": r["created_at"],
        }
        for r in rows
    ]


@router.post("/notifications/read", status_code=204)
def read_notifications(conn: Db, me: Me) -> None:
    conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (me["id"],))


# ---- reports and contact ---------------------------------------------------------------------


class Report(BaseModel):
    targetType: Literal["track", "playlist", "user"]
    targetId: Annotated[str, StringConstraints(min_length=1, max_length=64)]
    reason: Literal["spam", "offensive", "copyright", "impersonation", "other"]
    details: Text = ""


@router.post("/reports", status_code=201)
def report(body: Report, conn: Db, me: Me) -> dict:
    conn.execute(
        "INSERT INTO reports (reporter_id, target_type, target_id, reason, details, created_at)"
        " VALUES (?, ?, ?, ?, ?, ?)",
        (me["id"], body.targetType, body.targetId, body.reason, body.details, db.now()),
    )
    return {"received": True}


class Contact(BaseModel):
    email: Annotated[str, StringConstraints(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)]
    subject: Name
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=5, max_length=2000)]


@router.post("/contact", status_code=201)
def contact(body: Contact, conn: Db, me: Me) -> dict:
    """Stored in the database. The demo sends no email."""
    conn.execute(
        "INSERT INTO messages (user_id, email, subject, body, created_at) VALUES (?, ?, ?, ?, ?)",
        (me["id"], body.email, body.subject, body.body, db.now()),
    )
    return {"received": True}
