import re
from urllib.parse import quote
from uuid import UUID

from fastapi import Request
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.clients.storage import FileType, read_file, send_file
from app.core.errors import NotFound
from app.core.language import TEXTS
from app.songs.audio import replace_tag
from app.songs.cards import find_visible_song
from app.users.models import User

NOT_IN_A_FILE_NAME = re.compile(r'[\\/:*?"<>|\x00-\x1f\x7f]')


class LostAudioError(RuntimeError):
    pass


def make_download_headers(title: str) -> dict[str, str]:
    file_name = f"{NOT_IN_A_FILE_NAME.sub('_', title)}.mp3"

    return {
        "Cache-Control": "private, no-store",
        "Content-Disposition": f"attachment; filename*=UTF-8''{quote(file_name, safe='')}",
    }


def send_audio(
    session: Session, viewer: User | None, public_id: UUID, request: Request
) -> Response:
    song = find_visible_song(session, viewer, public_id)

    if song.file_name is None:
        raise NotFound

    return send_file(song.file_name, request)


def send_download(session: Session, user: User, public_id: UUID) -> Response:
    song = find_visible_song(session, user, public_id)

    if song.user_id != user.id or song.file_name is None or song.title is None:
        raise NotFound

    audio = read_file(song.file_name)

    if audio is None:
        raise LostAudioError(song.id)

    tagged = replace_tag(audio, song.title, user.name, TEXTS[user.language]["songs"]["made_by_ai"])

    return Response(
        tagged, media_type=FileType.MP3.value, headers=make_download_headers(song.title)
    )
