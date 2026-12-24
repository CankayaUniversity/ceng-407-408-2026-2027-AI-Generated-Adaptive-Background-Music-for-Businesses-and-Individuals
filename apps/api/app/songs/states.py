from datetime import UTC, datetime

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


def change_state(song: Song, state: SongState) -> None:
    if state not in NEXT_STATES[song.state]:
        raise WrongStateChange

    song.state = state

    if state is SongState.WORKING:
        song.started_at = datetime.now(UTC)
    else:
        song.ended_at = datetime.now(UTC)


def fail_song(song: Song, reason: FailureReason) -> None:
    change_state(song, SongState.FAILED)

    song.failure_reason = reason
