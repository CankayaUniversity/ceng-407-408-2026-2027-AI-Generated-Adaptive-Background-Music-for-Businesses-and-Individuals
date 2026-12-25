from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, Field, SecretStr

from app.core.schemas import Input, text
from app.users.schemas import Email, PersonName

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


class NewAccount(Input):
    token: Token
    name: PersonName
    password: Password

    is_adult: Literal[True]
    accepts_terms: Literal[True]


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
