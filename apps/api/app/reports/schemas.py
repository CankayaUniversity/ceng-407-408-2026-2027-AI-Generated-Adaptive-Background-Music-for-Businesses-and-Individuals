from datetime import datetime
from enum import StrEnum
from typing import Annotated, Self
from uuid import UUID

from pydantic import BaseModel, model_validator

from app.core.schemas import Input, Named, text
from app.users.schemas import Maker, Username


class ReportKind(StrEnum):
    SONG = "song"
    PLAYLIST = "playlist"
    PERSON = "person"
    QUESTION = "question"


class ReportReason(StrEnum):
    COPYRIGHT = "copyright"
    HARMFUL = "harmful"
    SPAM = "spam"
    OTHER = "other"


class ReportDecision(StrEnum):
    KEEP = "keep"
    HIDE = "hide"
    SHOW = "show"


class WrongTarget(ValueError):
    pass


class WordsAreMissing(ValueError):
    pass


class NewReport(Input):
    kind: ReportKind
    song_id: UUID | None = None
    playlist_id: UUID | None = None
    username: Username | None = None
    reason: ReportReason
    words: Annotated[str, text(1000, 0)] = ""

    @model_validator(mode="after")
    def check_target(self) -> Self:
        targets = {
            ReportKind.SONG: self.song_id,
            ReportKind.PLAYLIST: self.playlist_id,
            ReportKind.PERSON: self.username,
        }

        given = {kind for kind, target in targets.items() if target is not None}

        if given != targets.keys() & {self.kind}:
            raise WrongTarget

        return self

    @model_validator(mode="after")
    def check_words(self) -> Self:
        needs_words = self.kind is ReportKind.QUESTION or self.reason is ReportReason.COPYRIGHT

        if needs_words and not self.words:
            raise WordsAreMissing

        return self


class Report(BaseModel):
    id: UUID
    kind: ReportKind
    reason: ReportReason
    words: str
    created_at: datetime
    reporter: Maker
    song: Named | None
    playlist: Named | None
    person: Maker | None
    decision: ReportDecision | None
    decided_at: datetime | None


class NewDecision(Input):
    decision: ReportDecision
