from enum import StrEnum
from uuid import UUID

from sqlalchemy.orm import Session

from app.admin.models import AuditAction, AuditEntry
from app.users.models import User

type AuditTarget = User | UUID | StrEnum


def name_target(target: AuditTarget) -> str:
    match target:
        case User():
            return target.username
        case UUID():
            return str(target)
        case StrEnum():
            return target.value


def record_action(session: Session, admin: User, action: AuditAction, target: AuditTarget) -> None:
    session.add(
        AuditEntry(
            admin_public_id=admin.public_id,
            admin=admin.username,
            action=action,
            target=name_target(target),
        )
    )
