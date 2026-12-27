from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol

LONGEST_PROMPT = 4_100


@dataclass(frozen=True)
class MadeSong:
    service_id: str
    audio: bytes


@dataclass(frozen=True)
class MusicAccount:
    plan: str
    can_make_songs: bool


class MusicError(Exception):
    pass


class WrongKey(MusicError):
    pass


class WrongLength(MusicError):
    pass


class PromptRefused(MusicError):
    def __init__(self, suggestion: str | None) -> None:
        super().__init__()

        self.suggestion = suggestion


class NotStarted(MusicError):
    pass


class ServiceRefused(NotStarted):
    def __init__(self, status: int) -> None:
        super().__init__(status)

        self.status = status


class ServiceBusy(NotStarted):
    pass


class ServiceUnreachable(NotStarted):
    pass


class ResultUnknown(MusicError):
    pass


class MusicService(Protocol):
    name: str
    model: str
    kilobits_per_second: int

    def find_price(self, length_ms: int) -> Decimal: ...

    def make_song(self, prompt: str, length_ms: int, *, instrumental: bool) -> MadeSong: ...


class MusicAccountReader(Protocol):
    def read_account(self) -> MusicAccount: ...
