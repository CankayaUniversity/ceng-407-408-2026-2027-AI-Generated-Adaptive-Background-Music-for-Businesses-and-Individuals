from datetime import UTC, datetime
from http import HTTPStatus
from typing import Any

import sqlalchemy as sa
from psycopg.errors import UniqueViolation
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.users.models import User, UserStyle
from app.users.schemas import ChangedMe
from app.users.service import CURRENT_TERMS, lock_person

FIELDS_OF_ONE_COLUMN = {"name", "username", "bio", "venue_type", "language"}
FIELDS_THAT_CAN_BE_EMPTY = {"venue_type"}


class UsernameTaken(AppError):
    status = HTTPStatus.CONFLICT
    code = "username_taken"


def is_username_free(session: Session, user: User, username: str) -> bool:
    of_another_person = sa.exists().where(User.username == username, User.id != user.id)

    return session.scalar(sa.select(of_another_person)) is False


def find_new_values(changes: ChangedMe) -> dict[str, Any]:
    values = {
        name: value
        for name, value in changes.model_dump(
            include=FIELDS_OF_ONE_COLUMN, exclude_unset=True
        ).items()
        if value is not None or name in FIELDS_THAT_CAN_BE_EMPTY
    }

    return values | (
        changes.preferences.model_dump(exclude_none=True) if changes.preferences else {}
    )


def change_account(session: Session, user: User, changes: ChangedMe) -> None:
    lock_person(session, user.id)

    for name, value in find_new_values(changes).items():
        setattr(user, name, value)

    if changes.favourite_styles is not None:
        user.styles = [UserStyle(slug=slug) for slug in changes.favourite_styles]

    if changes.accepted_terms is not None and user.accepted_terms != CURRENT_TERMS:
        user.accepted_terms = CURRENT_TERMS
        user.accepted_terms_at = datetime.now(UTC)

    if changes.has_finished_onboarding and user.finished_onboarding_at is None:
        user.finished_onboarding_at = datetime.now(UTC)

    try:
        session.commit()
    except IntegrityError as error:
        if not isinstance(error.orig, UniqueViolation):
            raise

        raise UsernameTaken from None
