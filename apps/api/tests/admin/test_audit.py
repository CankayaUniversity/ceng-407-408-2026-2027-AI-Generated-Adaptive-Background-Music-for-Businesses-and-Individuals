from uuid import UUID, uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session

from app.admin.audit import AuditTarget, record_action
from app.admin.models import AuditAction, AuditEntry, ProviderKind, SettingsGroup
from app.core.database import engine
from app.users.models import User
from tests.samples import save


def record(admin: User, action: AuditAction, target: AuditTarget) -> None:
    with Session(engine) as session, session.begin():
        record_action(session, admin, action, target)


def find_entries() -> list[AuditEntry]:
    with Session(engine) as session:
        return list(session.scalars(sa.select(AuditEntry).order_by(AuditEntry.id)))


def test_an_entry_says_who_did_what_and_to_what(admin: User, user: User) -> None:
    invitation = UUID("0b9f2f0e-9c55-4d6c-8a0e-3a3c4b7a1d11")

    record(admin, AuditAction.BLOCK_ACCOUNT, user)
    record(admin, AuditAction.DELETE_INVITATION, invitation)
    record(admin, AuditAction.CHANGE_PROVIDER, ProviderKind.MUSIC)

    entries = find_entries()

    assert [(entry.action, entry.target) for entry in entries] == [
        (AuditAction.BLOCK_ACCOUNT, user.username),
        (AuditAction.DELETE_INVITATION, str(invitation)),
        (AuditAction.CHANGE_PROVIDER, "music"),
    ]
    assert {(entry.admin, entry.admin_public_id) for entry in entries} == {
        (admin.username, admin.public_id)
    }
    assert all(entry.made_at.tzinfo is not None for entry in entries)


def test_an_action_that_fails_leaves_no_entry(admin: User) -> None:
    with Session(engine) as session:
        record_action(session, admin, AuditAction.DECIDE_REPORT, uuid4())
        session.flush()
        session.rollback()

    assert find_entries() == []


def test_an_entry_stays_when_its_admin_is_deleted(admin: User) -> None:
    record(admin, AuditAction.DELETE_ACCOUNT, admin)

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == admin.id))

    assert [entry.admin for entry in find_entries()] == [admin.username]


@pytest.mark.parametrize(
    "statement",
    [
        "UPDATE audit_log SET target = 'other'",
        "DELETE FROM audit_log",
        "TRUNCATE audit_log",
    ],
)
def test_the_database_refuses_to_change_or_delete_an_entry(admin: User, statement: str) -> None:
    record(admin, AuditAction.CHANGE_BUDGET, SettingsGroup.BUDGET)

    with (
        pytest.raises(DBAPIError, match="audit_log accepts only new rows"),
        engine.begin() as connection,
    ):
        connection.execute(sa.text(statement))

    assert [entry.target for entry in find_entries()] == ["budget"]


@pytest.mark.parametrize(
    "target", ["", "someone@example.com", "a long enough example", "sk_" + "0123456789abcdef" * 3]
)
def test_the_database_refuses_an_email_a_password_and_a_key(admin: User, target: str) -> None:
    with pytest.raises(IntegrityError):
        save(
            AuditEntry(
                admin_public_id=admin.public_id,
                admin=admin.username,
                action=AuditAction.CHANGE_MAIL_ACCOUNT,
                target=target,
            )
        )
