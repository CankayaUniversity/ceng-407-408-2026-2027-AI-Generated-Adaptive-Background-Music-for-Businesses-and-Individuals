import json
from datetime import datetime
from decimal import Decimal
from ipaddress import ip_address, ip_network
from typing import Annotated, Literal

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
)

from app.admin.models import (
    BUDGET_DECIMALS,
    BUDGET_DIGITS,
    MOST_SONGS_AT_ONCE,
    ProviderKind,
    ProviderService,
)
from app.clients.keys import is_usable_key
from app.clients.language_model import OWN_FIELDS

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


class WrongAddress(ValueError):
    pass


class ReplacedField(ValueError):
    pass


class UnusableKey(ValueError):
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


def check_extra_fields(fields: dict[str, JsonValue]) -> dict[str, JsonValue]:
    if OWN_FIELDS & fields.keys():
        raise ReplacedField

    json.dumps(fields, allow_nan=False)

    return fields


def check_key(key: SecretStr) -> SecretStr:
    value = key.get_secret_value().strip()

    if not is_usable_key(value):
        raise UnusableKey

    return SecretStr(value)


Address = Annotated[HttpUrl, AfterValidator(check_address), PlainSerializer(str)]
ExtraFields = Annotated[dict[str, JsonValue], AfterValidator(check_extra_fields)]
ModelName = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200, pattern=r"^[!-~]+$")
]
ProviderKey = Annotated[SecretStr, AfterValidator(check_key)]


class Settings(BaseModel):
    model_config = ConfigDict(extra="forbid", hide_input_in_errors=True)


class LanguageModelSettings(Settings):
    kind: Literal[ProviderKind.PHOTO, ProviderKind.TEXT]
    service: Literal[ProviderService.OPENAI_FORMAT]

    address: Address
    model: ModelName
    extra_fields: ExtraFields


class MusicSettings(Settings):
    kind: Literal[ProviderKind.MUSIC]
    service: Literal[ProviderService.ELEVENLABS]

    model: ModelName
    songs_at_once: Annotated[int, Field(ge=1, le=MOST_SONGS_AT_ONCE)]


class NewLanguageModelSettings(LanguageModelSettings):
    key: ProviderKey | None = None


class NewMusicSettings(MusicSettings):
    key: ProviderKey | None = None


class BudgetSettings(Settings):
    monthly_budget: (
        Annotated[Decimal, Field(ge=0, max_digits=BUDGET_DIGITS, decimal_places=BUDGET_DECIMALS)]
        | None
    )


class SavedProvider(BaseModel):
    settings: LanguageModelSettings | MusicSettings

    last_four: str
    changed_at: datetime
