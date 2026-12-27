from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.companies import find_photo_company
from app.admin.models import AuditAction, SettingsGroup
from app.admin.schemas import Budget, ChangedBudget, NewProviderSettings
from app.admin.service import find_monthly_budget, save_budget, write_provider
from app.songs.budget import find_costs_of_this_month
from app.users.models import User
from app.users.service import end_photo_consents


def replace_provider(session: Session, admin: User, settings: NewProviderSettings) -> None:
    company_with_consent = find_photo_company(session)

    record_action(session, admin, AuditAction.CHANGE_PROVIDER, settings.kind)
    write_provider(session, settings)

    if find_photo_company(session) not in (None, company_with_consent):
        end_photo_consents(session)

    session.commit()


def replace_budget(session: Session, admin: User, budget: ChangedBudget) -> None:
    record_action(session, admin, AuditAction.CHANGE_BUDGET, SettingsGroup.BUDGET)

    save_budget(session, budget)


def find_budget(session: Session) -> Budget:
    return Budget(
        monthly_budget=find_monthly_budget(session),
        spent_this_month=find_costs_of_this_month(session),
    )
