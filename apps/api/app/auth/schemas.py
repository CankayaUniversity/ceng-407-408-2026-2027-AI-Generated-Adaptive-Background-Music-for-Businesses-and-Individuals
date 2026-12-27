from datetime import datetime
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, Field, SecretStr, model_validator

from app.core.schemas import Input, text
from app.users.schemas import Email, PersonName, TermsVersion

SHORTEST_PASSWORD = 10
LONGEST_PASSWORD = 200

TypedPassword = Annotated[SecretStr, Field(min_length=1, max_length=LONGEST_PASSWORD)]
Password = Annotated[SecretStr, Field(min_length=SHORTEST_PASSWORD, max_length=LONGEST_PASSWORD)]
Token = Annotated[str, text(100, 20)]


class SignUpOptions(BaseModel):
    sign_up_is_open: bool


class EmailAddress(Input):
    email: Email


class LinkToken(Input):
    token: Token


class OpenedLink(BaseModel):
    email: str


class InvalidTermsAcceptance(ValueError):
    pass


class NewAccount(Input):
    token: Token
    name: PersonName
    password: Password

    is_adult: Literal[True]
    accepted_terms: TermsVersion | None = None
    accepts_terms: Literal[True] | None = None

    @model_validator(mode="after")
    def check_terms(self) -> Self:
        if (self.accepted_terms is None) == (self.accepts_terms is None):
            raise InvalidTermsAcceptance

        return self


class Credentials(Input):
    email: Email
    password: TypedPassword


class NewPassword(Input):
    token: Token
    password: Password


class ChangedPassword(Input):
    current_password: TypedPassword
    new_password: Password


class PasswordCheck(Input):
    password: TypedPassword


class Device(BaseModel):
    id: UUID

    browser: str | None
    system: str | None

    last_used_at: datetime
    is_this_one: bool
