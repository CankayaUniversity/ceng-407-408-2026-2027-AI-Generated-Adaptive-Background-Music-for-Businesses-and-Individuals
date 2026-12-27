from http import HTTPStatus
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.admin import mail
from app.admin.accounts import block, read_accounts, remove_account, save_role, unblock
from app.admin.changes import find_budget, replace_budget, replace_provider
from app.admin.connection import Connections, check_connection, find_connections
from app.admin.dashboard import make_dashboard
from app.admin.door import replace_door
from app.admin.invitations import create_invitation, find_invitations, remove_invitation
from app.admin.models import ProviderKind
from app.admin.records import read_audit_entries, read_work
from app.admin.schemas import (
    Account,
    AuditEntry,
    Budget,
    ChangedBudget,
    ChangedRole,
    ConnectionTest,
    Dashboard,
    Door,
    Invitation,
    MadeInvitation,
    NewBlock,
    NewInvitation,
    NewMailAccount,
    NewProviderSettings,
    SavedMailAccount,
    SavedProvider,
    SiteChoices,
    WorkEntry,
)
from app.admin.service import find_providers, find_site_choices, save_site_choices
from app.auth.access import Admin, admin
from app.core.database import DatabaseSession
from app.core.pages import Cursor, Page
from app.core.schemas import text

LONGEST_SEARCH = 100
MOST_DAYS = 90
USUAL_DAYS = 30

router = APIRouter(prefix="/api/admin")


@router.get("/providers", dependencies=[Depends(admin)])
def list_providers(session: DatabaseSession) -> list[SavedProvider]:
    return find_providers(session)


@router.put("/providers", status_code=HTTPStatus.NO_CONTENT)
def change_provider(user: Admin, body: NewProviderSettings, session: DatabaseSession) -> None:
    replace_provider(session, user, body)


@router.post("/providers/{kind}/test")
def test_provider(
    user: Admin,
    kind: ProviderKind,
    session: DatabaseSession,
    connections: Annotated[Connections, Depends(find_connections)],
) -> ConnectionTest:
    return check_connection(session, user, connections, kind)


@router.get("/budget", dependencies=[Depends(admin)])
def read_budget(session: DatabaseSession) -> Budget:
    return find_budget(session)


@router.put("/budget", status_code=HTTPStatus.NO_CONTENT)
def change_budget(user: Admin, body: ChangedBudget, session: DatabaseSession) -> None:
    replace_budget(session, user, body)


@router.get("/dashboard", dependencies=[Depends(admin)])
def read_dashboard(
    session: DatabaseSession, days: Annotated[int, Query(ge=1, le=MOST_DAYS)] = USUAL_DAYS
) -> Dashboard:
    return make_dashboard(session, days)


@router.get("/work", dependencies=[Depends(admin)])
def list_work(session: DatabaseSession, cursor: Cursor = None) -> Page[WorkEntry]:
    return read_work(session, cursor)


@router.get("/audit", dependencies=[Depends(admin)])
def list_audit_entries(session: DatabaseSession, cursor: Cursor = None) -> Page[AuditEntry]:
    return read_audit_entries(session, cursor)


@router.get("/site", dependencies=[Depends(admin)])
def read_site_choices(session: DatabaseSession) -> SiteChoices:
    return find_site_choices(session)


@router.put("/site", status_code=HTTPStatus.NO_CONTENT)
def change_site_choices(user: Admin, choices: SiteChoices, session: DatabaseSession) -> None:
    save_site_choices(session, user, choices)


@router.post("/door")
def change_door(user: Admin, session: DatabaseSession) -> Door:
    return Door(word=replace_door(session, user))


@router.get("/mail", dependencies=[Depends(admin)])
def read_mail_account(session: DatabaseSession) -> SavedMailAccount | None:
    return mail.find_mail_account(session)


@router.put("/mail", status_code=HTTPStatus.NO_CONTENT)
def change_mail_account(user: Admin, account: NewMailAccount, session: DatabaseSession) -> None:
    mail.save_mail_account(session, user, account)


@router.post("/mail/test", status_code=HTTPStatus.NO_CONTENT)
def send_test_mail(user: Admin, session: DatabaseSession) -> None:
    mail.send_test_mail(session, user)


@router.get("/invitations", dependencies=[Depends(admin)])
def list_invitations(session: DatabaseSession) -> list[Invitation]:
    return find_invitations(session)


@router.post("/invitations", status_code=HTTPStatus.CREATED)
def invite_person(
    user: Admin, invitation: NewInvitation, session: DatabaseSession
) -> MadeInvitation:
    return create_invitation(session, user, invitation)


@router.delete("/invitations/{invitation_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_invitation(user: Admin, invitation_id: UUID, session: DatabaseSession) -> None:
    remove_invitation(session, user, invitation_id)


@router.get("/accounts", dependencies=[Depends(admin)])
def list_accounts(
    session: DatabaseSession,
    words: Annotated[str, text(LONGEST_SEARCH, 0), Query()] = "",
    cursor: Cursor = None,
) -> Page[Account]:
    return read_accounts(session, words, cursor)


@router.put("/accounts/{account_id}/role", status_code=HTTPStatus.NO_CONTENT)
def change_role(user: Admin, account_id: UUID, body: ChangedRole, session: DatabaseSession) -> None:
    save_role(session, user, account_id, body.role)


@router.put("/accounts/{account_id}/block", status_code=HTTPStatus.NO_CONTENT)
def block_account(user: Admin, account_id: UUID, body: NewBlock, session: DatabaseSession) -> None:
    block(session, user, account_id, body.reason)


@router.delete("/accounts/{account_id}/block", status_code=HTTPStatus.NO_CONTENT)
def unblock_account(user: Admin, account_id: UUID, session: DatabaseSession) -> None:
    unblock(session, user, account_id)


@router.delete("/accounts/{account_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_account(user: Admin, account_id: UUID, session: DatabaseSession) -> None:
    remove_account(session, user, account_id)
