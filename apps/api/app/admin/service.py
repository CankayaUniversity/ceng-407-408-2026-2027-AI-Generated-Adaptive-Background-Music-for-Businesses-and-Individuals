from decimal import Decimal
from http import HTTPStatus
from typing import Any

import sqlalchemy as sa
from pydantic import SecretStr
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

from app.admin.models import SHOWN_CHARACTERS, Provider, ProviderKind, SavedKey, SiteSettings
from app.admin.schemas import (
    BudgetSettings,
    NewLanguageModelSettings,
    NewMusicSettings,
    SavedProvider,
)
from app.core.errors import AppError, WrongInput
from app.core.security import decrypt, encrypt, encrypt_again

SHORTEST_KEY_THAT_SHOWS_ITS_END = 16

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


def save_key(session: Session, name: str, key: SecretStr) -> None:
    write_key(session, name, key)

    session.commit()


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

    return (provider.service, provider.address) != (values["service"], values.get("address"))


def save_provider(session: Session, settings: NewLanguageModelSettings | NewMusicSettings) -> None:
    values = settings.model_dump(exclude={"key"})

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

    session.commit()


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


def save_budget(session: Session, settings: BudgetSettings) -> None:
    new = postgresql.insert(SiteSettings).values(settings.model_dump())

    session.execute(
        new.on_conflict_do_update(
            index_elements=[SiteSettings.is_only_row],
            set_={"monthly_budget": new.excluded.monthly_budget},
        )
    )

    session.commit()


def find_monthly_budget(session: Session) -> Decimal | None:
    return session.scalar(sa.select(SiteSettings.monthly_budget))


def lock_monthly_budget(session: Session) -> Decimal | None:
    return session.scalar(sa.select(SiteSettings.monthly_budget).with_for_update())
