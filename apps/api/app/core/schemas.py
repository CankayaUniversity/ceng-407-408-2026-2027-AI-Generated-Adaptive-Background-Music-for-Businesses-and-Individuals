from uuid import UUID

from pydantic import BaseModel, ConfigDict, StringConstraints

WITHOUT_NULL_CHARACTER = r"^[^\x00]*$"


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Named(BaseModel):
    id: UUID
    title: str | None


def find_named(public_id: UUID | None, title: str | None) -> Named | None:
    return None if public_id is None else Named(id=public_id, title=title)


def text(most: int, least: int = 1) -> StringConstraints:
    return StringConstraints(
        strip_whitespace=True, min_length=least, max_length=most, pattern=WITHOUT_NULL_CHARACTER
    )
