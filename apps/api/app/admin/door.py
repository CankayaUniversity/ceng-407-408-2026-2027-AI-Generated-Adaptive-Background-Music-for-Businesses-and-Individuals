from secrets import token_hex

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import DOOR_LENGTH, AdminDoor, AuditAction, SettingsGroup
from app.users.models import User
from app.users.schemas import MODERATOR_ROLES

LETTERS_OF_A_BYTE = 2


def find_door_for(session: Session, user: User) -> str | None:
    if user.role not in MODERATOR_ROLES:
        return None

    return session.scalars(sa.select(AdminDoor.word)).one()


def replace_door(session: Session, admin: User) -> str:
    word = token_hex(DOOR_LENGTH // LETTERS_OF_A_BYTE)

    session.execute(sa.update(AdminDoor).values(word=word))

    record_action(session, admin, AuditAction.CHANGE_DOOR, SettingsGroup.DOOR)

    session.commit()

    return word
