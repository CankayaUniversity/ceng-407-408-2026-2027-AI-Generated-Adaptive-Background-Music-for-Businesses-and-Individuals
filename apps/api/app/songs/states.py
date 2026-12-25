from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.notifications.schemas import NotificationKind
from app.notifications.service import notify
from app.songs.models import FailureReason, Song, SongState

NEXT_STATES = {
    SongState.WAITING: {SongState.WORKING, SongState.CANCELED},
    SongState.WORKING: {
        SongState.READY,
        SongState.CANCELED,
        SongState.FAILED,
        SongState.NEEDS_REVIEW,
    },
    SongState.READY: set[SongState](),
    SongState.CANCELED: set[SongState](),
    SongState.FAILED: set[SongState](),
    SongState.NEEDS_REVIEW: set[SongState](),
}

OPEN_STATES = {state for state, next_states in NEXT_STATES.items() if next_states}


class WrongStateChange(Exception):
    pass


def find_news(state: SongState) -> NotificationKind | None:
    match state:
        case SongState.READY:
            return NotificationKind.SONG_READY
        case SongState.FAILED | SongState.NEEDS_REVIEW:
            return NotificationKind.SONG_FAILED
        case SongState.WAITING | SongState.WORKING | SongState.CANCELED:
            return None


def change_state(session: Session, song: Song, state: SongState) -> None:
    if state not in NEXT_STATES[song.state]:
        raise WrongStateChange

    song.state = state

    if state is SongState.WORKING:
        song.started_at = datetime.now(UTC)
    else:
        song.ended_at = datetime.now(UTC)

    news = find_news(state)

    if news is not None:
        notify(session, song.user_id, news, song_id=song.id, song_title=song.title)


def fail_song(session: Session, song: Song, reason: FailureReason) -> None:
    change_state(session, song, SongState.FAILED)

    song.failure_reason = reason
