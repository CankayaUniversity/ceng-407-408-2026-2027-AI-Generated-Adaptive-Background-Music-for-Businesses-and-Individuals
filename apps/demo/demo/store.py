"""Keep the generated tracks on disk and only the newest 5 of them.

Layout under apps/demo/data/ (git-ignored, mounted as a volume in Docker):

    data/tracks.json        index, newest first
    data/tracks/<id>.mp3    one file per track, id = 32-character uuid4 hex

The demo runs a single worker, so plain synchronous file access is enough. This module only stores
bytes it is given; generating them is elevenlabs.compose()'s job.
"""

import json
import os
import re
import uuid
from datetime import UTC, datetime
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
KEEP = 5

_ID = re.compile(r"^[0-9a-f]{32}$")


def _index_file() -> Path:
    return DATA_DIR / "tracks.json"


def _tracks_dir() -> Path:
    return DATA_DIR / "tracks"


def _read_index() -> list[dict]:
    """The stored entries, newest first; a missing, empty or broken file counts as no tracks."""
    try:
        entries = json.loads(_index_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    if not isinstance(entries, list):
        return []
    valid = [e for e in entries if isinstance(e, dict) and _ID.match(str(e.get("id", "")))]
    return sorted(valid, key=lambda e: str(e.get("created_at", "")), reverse=True)


def _write_index(entries: list[dict]) -> None:
    """Write through a temporary file and rename it, so a crash never leaves half a JSON file."""
    target = _index_file()
    temporary = target.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(temporary, target)


def save_track(
    mp3: bytes,
    *,
    prompt: str,
    length_ms: int,
    instrumental: bool,
    title: str = "",
    summary: str = "",
) -> dict:
    """Store the MP3 and its details, drop everything beyond the newest 5 and return the entry."""
    _tracks_dir().mkdir(parents=True, exist_ok=True)
    track_id = uuid.uuid4().hex
    filename = f"{track_id}.mp3"
    (_tracks_dir() / filename).write_bytes(mp3)

    entry = {
        "id": track_id,
        "title": title,
        "prompt": prompt,
        "summary": summary,
        "length_ms": length_ms,
        "instrumental": instrumental,
        "created_at": datetime.now(UTC).isoformat(),
        "filename": filename,
    }
    entries = [entry, *_read_index()]
    kept, dropped = entries[:KEEP], entries[KEEP:]
    _write_index(kept)
    for old in dropped:
        (_tracks_dir() / f"{old['id']}.mp3").unlink(missing_ok=True)
    return entry


def list_tracks() -> list[dict]:
    """The newest 5 tracks, newest first."""
    return _read_index()[:KEEP]


def track_path(track_id: str) -> Path | None:
    """The MP3 of a stored track, or None if the id is not a stored track or its file is gone.

    Only a 32-character lowercase hex id is accepted, so the id can never point outside data/.
    """
    if not _ID.match(track_id):
        return None
    if not any(entry["id"] == track_id for entry in list_tracks()):
        return None
    path = _tracks_dir() / f"{track_id}.mp3"
    return path if path.is_file() else None
