from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel

from app.core.schemas import Named
from app.users.schemas import Maker


class NotificationKind(StrEnum):
    SONG_READY = "song_ready"
    SONG_FAILED = "song_failed"
    NEW_FOLLOWER = "new_follower"
    PLAYLIST_COPIED = "playlist_copied"
    REPORT_DECIDED = "report_decided"
    REPORT_ACCEPTED = "report_accepted"
    REPORT_REFUSED = "report_refused"
    CONTENT_HIDDEN = "content_hidden"
    CONTENT_SHOWN = "content_shown"
    QUESTION_READ = "question_read"


class Notification(BaseModel):
    id: UUID
    kind: NotificationKind
    created_at: datetime
    is_read: bool
    person: Maker | None
    song: Named | None
    playlist: Named | None


class NotificationCount(BaseModel):
    unread: int
