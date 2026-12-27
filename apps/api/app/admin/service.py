from decimal import Decimal
from http import HTTPStatus
from typing import Any

import sqlalchemy as sa
from pydantic import SecretStr
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import (
    SHOWN_CHARACTERS,
    AuditAction,
    Provider,
    ProviderKind,
    SavedKey,
    SettingsGroup,
    SiteSettings,
)
from app.admin.schemas import (
    ChangedBudget,
    NewProviderSettings,
    SavedProvider,
    SiteChoices,
)
from app.core.errors import AppError, WrongInput
from app.core.security import decrypt, encrypt, encrypt_again
from app.users.models import User

SHORTEST_KEY_THAT_SHOWS_ITS_END = 16

FIRST_SITE_CHOICES = SiteChoices(
    sign_up_is_open=False,
    web_address="http://localhost:3000",
    songs_each_day=10,
    operator="",
)

UNUSED_COLUMNS = {
    column.key: None for column in (Provider.address, Provider.extra_fields, Provider.songs_at_once)
}

FIND_PROVIDERS = (
    sa.select(Provider, SavedKey)
    .join(SavedKey, SavedKey.name == Provider.kind)
    .execution_options(populate_existing=True)
)


class ServiceNotReady(AppError):
    status = HTTPStatus.SERVICE_UNAVAILABLE
    code = "not_available"


def write_key(session: Session, name: str, key: SecretStr) -> None:
    value = key.get_secret_value().strip()

    if not value:
        raise WrongInput

    shows_its_end = len(value) >= SHORTEST_KEY_THAT_SHOWS_ITS_END

    new = postgresql.insert(SavedKey).values(
        name=name,
        encrypted_key=encrypt(SecretStr(value)),
        last_four=value[-SHOWN_CHARACTERS:] if shows_its_end else "",
    )

    replaced_columns = (SavedKey.encrypted_key, SavedKey.last_four, SavedKey.changed_at)

    session.execute(
        new.on_conflict_do_update(
            index_elements=[SavedKey.name],
            set_={column.key: new.excluded[column.key] for column in replaced_columns},
        )
    )


def read_key(session: Session, name: str) -> SecretStr | None:
    find_key = sa.select(SavedKey.encrypted_key).where(SavedKey.name == name)

    encrypted = session.scalar(find_key)

    return None if encrypted is None else decrypt(encrypted)


def encrypt_keys_again(session: Session) -> None:
    lock_current_rows = (
        sa.select(SavedKey).with_for_update().execution_options(populate_existing=True)
    )

    for saved in session.scalars(lock_current_rows):
        saved.encrypted_key = encrypt_again(saved.encrypted_key)

    session.commit()


def find_provider(session: Session, kind: ProviderKind) -> sa.Row[Provider, SavedKey] | None:
    return session.execute(FIND_PROVIDERS.where(Provider.kind == kind)).one_or_none()


def lock_provider(session: Session, kind: ProviderKind) -> sa.Row[Provider, SavedKey] | None:
    lock = FIND_PROVIDERS.where(Provider.kind == kind).with_for_update(of=Provider)

    return session.execute(lock).one_or_none()


def lock_songs_at_once(session: Session) -> int | None:
    row = lock_provider(session, ProviderKind.MUSIC)

    return None if row is None else row[0].songs_at_once


def needs_a_new_key(session: Session, values: dict[str, Any]) -> bool:
    row = lock_provider(session, values["kind"])

    if row is None:
        return True

    provider, _ = row

    return (provider.service, provider.address) != (values["service"], values["address"])


def write_provider(session: Session, settings: NewProviderSettings) -> None:
    values = UNUSED_COLUMNS | settings.model_dump(exclude={"key"})

    if settings.key is None and needs_a_new_key(session, values):
        raise WrongInput

    new = postgresql.insert(Provider).values(values)

    session.execute(
        new.on_conflict_do_update(
            index_elements=[Provider.kind],
            set_={name: new.excluded[name] for name in (*values, "changed_at")},
        )
    )

    if settings.key is not None:
        write_key(session, settings.kind, settings.key)


def find_providers(session: Session) -> list[SavedProvider]:
    rows = session.execute(FIND_PROVIDERS.order_by(Provider.kind))

    return [
        SavedProvider.model_validate(
            {
                "settings": provider,
                "last_four": saved_key.last_four,
                "changed_at": provider.changed_at,
            },
            from_attributes=True,
        )
        for provider, saved_key in rows
    ]


def write_site_settings(session: Session, settings: ChangedBudget | SiteChoices) -> None:
    changes = settings.model_dump()

    first = FIRST_SITE_CHOICES.model_dump(exclude={"web_address"})
    new = postgresql.insert(SiteSettings).values(first | changes)

    session.execute(
        new.on_conflict_do_update(
            index_elements=[SiteSettings.is_only_row],
            set_={name: new.excluded[name] for name in changes},
        )
    )


def find_site_choices(session: Session) -> SiteChoices:
    settings = session.scalar(sa.select(SiteSettings).execution_options(populate_existing=True))

    if settings is None:
        return FIRST_SITE_CHOICES

    saved = {name: getattr(settings, name) for name in SiteChoices.model_fields}
    web_address = settings.web_address or FIRST_SITE_CHOICES.web_address

    return SiteChoices.model_validate(saved | {"web_address": web_address})


def has_web_address(session: Session) -> bool:
    return session.scalar(sa.select(SiteSettings.web_address)) is not None


def save_site_choices(session: Session, admin: User, choices: SiteChoices) -> None:
    write_site_settings(session, choices)

    record_action(session, admin, AuditAction.CHANGE_SITE_CHOICES, SettingsGroup.SITE_CHOICES)

    session.commit()


def save_budget(session: Session, settings: ChangedBudget) -> None:
    write_site_settings(session, settings)

    session.commit()


def find_monthly_budget(session: Session) -> Decimal | None:
    return session.scalar(sa.select(SiteSettings.monthly_budget))


def lock_monthly_budget(session: Session) -> Decimal | None:
    return session.scalar(sa.select(SiteSettings.monthly_budget).with_for_update())
