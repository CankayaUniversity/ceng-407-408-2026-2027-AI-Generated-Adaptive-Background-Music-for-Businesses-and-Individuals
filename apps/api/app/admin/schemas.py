import json
import re
from collections.abc import Set as AbstractSet
from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from ipaddress import ip_address, ip_network
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    JsonValue,
    PlainSerializer,
    SecretStr,
    StringConstraints,
    model_validator,
)

from app.admin.models import (
    BUDGET_DECIMALS,
    BUDGET_DIGITS,
    LARGEST_PORT,
    MOST_SONGS_EACH_DAY,
    ProviderKind,
    ProviderService,
)
from app.clients.keys import is_usable_key
from app.clients.language_model import claude, openai_format
from app.clients.mail import MailSecurity
from app.core.queue import MOST_SONGS_AT_ONCE
from app.core.schemas import Input, Named, text
from app.users.schemas import Email, Role

PRIVATE_NETWORKS = [
    ip_network(network)
    for network in (
        "127.0.0.0/8",
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
        "::1/128",
        "fc00::/7",
    )
]

NULL_CHARACTER = json.dumps("\x00").strip('"')
MAIL_PASSWORD_PATTERN = re.compile(r"[ -~]{1,200}")


class WrongAddress(ValueError):
    pass


class ReplacedField(ValueError):
    pass


class NullCharacter(ValueError):
    pass


class UnusableKey(ValueError):
    pass


class UnsafeMailServer(ValueError):
    pass


class UnusablePassword(ValueError):
    pass


def is_in_private_network(host: str) -> bool:
    try:
        address = ip_address(host.strip("[]"))
    except ValueError:
        return "." not in host

    return any(address in network for network in PRIVATE_NETWORKS)


def check_address(address: HttpUrl) -> HttpUrl:
    hidden_parts = (address.username, address.password, address.query, address.fragment)

    if any(part is not None for part in hidden_parts):
        raise WrongAddress

    if address.scheme != "https" and not is_in_private_network(address.host or "."):
        raise WrongAddress

    return address


def check_web_address(value: str) -> str:
    address = check_address(HttpUrl(value))

    if address.path != "/":
        raise WrongAddress

    return str(address).removesuffix("/")


def check_extra_fields(fields: dict[str, JsonValue]) -> dict[str, JsonValue]:
    if NULL_CHARACTER in json.dumps(fields, allow_nan=False):
        raise NullCharacter

    return fields


def keep_own_fields(own_fields: AbstractSet[str]) -> AfterValidator:
    def check(fields: dict[str, JsonValue]) -> dict[str, JsonValue]:
        if own_fields & fields.keys():
            raise ReplacedField

        return fields

    return AfterValidator(check)


def check_key(key: SecretStr) -> SecretStr:
    value = key.get_secret_value().strip()

    if not is_usable_key(value):
        raise UnusableKey

    return SecretStr(value)


def check_mail_password(password: SecretStr) -> SecretStr:
    if MAIL_PASSWORD_PATTERN.fullmatch(password.get_secret_value()) is None:
        raise UnusablePassword

    return password


Address = Annotated[HttpUrl, AfterValidator(check_address), PlainSerializer(str)]
WebAddress = Annotated[str, AfterValidator(check_web_address)]
ExtraFields = Annotated[dict[str, JsonValue], AfterValidator(check_extra_fields)]
ModelName = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200, pattern=r"^[!-~]+$")
]
ProviderKey = Annotated[SecretStr, AfterValidator(check_key)]
MailServerName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_lower=True, max_length=253, pattern=r"^[A-Za-z0-9.:-]+$"
    ),
]
MailUsername = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[!-~]+$")
]
MailPassword = Annotated[SecretStr, AfterValidator(check_mail_password)]


class Settings(Input):
    model_config = ConfigDict(hide_input_in_errors=True)


class OpenAiFormatSettings(Settings):
    kind: Literal[ProviderKind.PHOTO, ProviderKind.TEXT]
    service: Literal[ProviderService.OPENAI_FORMAT]

    address: Address
    model: ModelName
    extra_fields: Annotated[ExtraFields, keep_own_fields(openai_format.OWN_FIELDS)]


class ClaudeSettings(Settings):
    kind: Literal[ProviderKind.PHOTO, ProviderKind.TEXT]
    service: Literal[ProviderService.ANTHROPIC]

    model: ModelName
    extra_fields: Annotated[ExtraFields, keep_own_fields(claude.OWN_FIELDS)]


class MusicSettings(Settings):
    kind: Literal[ProviderKind.MUSIC]
    service: Literal[ProviderService.ELEVENLABS]

    model: ModelName
    songs_at_once: Annotated[int, Field(ge=1, le=MOST_SONGS_AT_ONCE)]


class NewOpenAiFormatSettings(OpenAiFormatSettings):
    key: ProviderKey | None = None


class NewClaudeSettings(ClaudeSettings):
    key: ProviderKey | None = None


class NewMusicSettings(MusicSettings):
    key: ProviderKey | None = None


type LanguageModelSettings = Annotated[
    OpenAiFormatSettings | ClaudeSettings, Field(discriminator="service")
]

type ProviderSettings = Annotated[
    OpenAiFormatSettings | ClaudeSettings | MusicSettings, Field(discriminator="service")
]

type NewProviderSettings = Annotated[
    NewOpenAiFormatSettings | NewClaudeSettings | NewMusicSettings, Field(discriminator="service")
]


class ChangedBudget(Settings):
    monthly_budget: (
        Annotated[Decimal, Field(ge=0, max_digits=BUDGET_DIGITS, decimal_places=BUDGET_DECIMALS)]
        | None
    )


class Budget(BaseModel):
    monthly_budget: Decimal | None
    spent_this_month: Decimal


class SiteChoices(Settings):
    sign_up_is_open: bool
    web_address: WebAddress
    songs_each_day: Annotated[int, Field(ge=0, le=MOST_SONGS_EACH_DAY)]
    operator: Annotated[str, text(200, 0)]
    contact_email: Email | None = None


class CompanyPurpose(StrEnum):
    PHOTO = "photo"
    TEXT = "text"
    MUSIC = "music"
    MAIL = "mail"


class Company(BaseModel):
    purpose: CompanyPurpose
    name: str


class SiteInformation(BaseModel):
    operator: str
    contact_email: str | None
    companies: list[Company]


class SavedProvider(BaseModel):
    settings: ProviderSettings

    last_four: str
    changed_at: datetime


class ConnectionTest(BaseModel):
    works: bool
    seconds: float
    answer: str


class DashboardDay(BaseModel):
    day: date
    songs: int
    plays: int
    problems: int
    cost: Decimal


class Dashboard(BaseModel):
    users: int
    songs: int
    plays: int
    problems: int
    cost: Decimal
    days: list[DashboardDay]


class WorkEntry(BaseModel):
    id: int
    kind: str
    service: str
    model: str
    started_at: datetime
    seconds: float | None
    cost: Decimal | None
    result: str | None
    error: str | None
    song: Named | None


class AuditEntry(BaseModel):
    id: int
    made_at: datetime
    admin: str
    action: str
    target: str


class Door(BaseModel):
    word: str


class MailAccount(Settings):
    server: MailServerName
    port: Annotated[int, Field(ge=1, le=LARGEST_PORT)]
    security: MailSecurity
    sender: Email
    username: MailUsername | None = None

    @model_validator(mode="after")
    def check_encryption(self) -> Self:
        if self.security is MailSecurity.NONE and not is_in_private_network(self.server):
            raise UnsafeMailServer

        return self


class NewMailAccount(MailAccount):
    password: MailPassword | None = None

    @model_validator(mode="after")
    def check_password_has_username(self) -> Self:
        if self.password is not None and self.username is None:
            raise UnusablePassword

        return self


class SavedMailAccount(BaseModel):
    account: MailAccount

    last_four: str | None
    changed_at: datetime


class NewInvitation(Input):
    email: Email
    role: Role = Role.USER


class Invitation(BaseModel):
    id: UUID
    email: str
    role: Role

    created_at: datetime
    ends_at: datetime


class MadeInvitation(Invitation):
    link: str
    was_mailed: bool


class Account(BaseModel):
    id: UUID
    email: str
    name: str
    username: str
    role: Role
    block_reason: str | None
    created_at: datetime
    song_count: int
    hidden_count: int


class ChangedRole(Input):
    role: Role


class NewBlock(Input):
    reason: Annotated[str, text(300)]
