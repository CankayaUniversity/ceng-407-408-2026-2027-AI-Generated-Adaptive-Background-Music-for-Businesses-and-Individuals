from sqlalchemy.orm import Session

from app.admin.audit import record_action
from app.admin.models import AuditAction, SettingsGroup
from app.admin.schemas import (
    Budget,
    ChangedBudget,
    NewLanguageModelSettings,
    NewMusicSettings,
)
from app.admin.service import find_monthly_budget, save_budget, save_provider
from app.songs.budget import find_costs_of_this_month
from app.users.models import User


def replace_provider(
    session: Session, admin: User, settings: NewLanguageModelSettings | NewMusicSettings
) -> None:
    record_action(session, admin, AuditAction.CHANGE_PROVIDER, settings.kind)

    save_provider(session, settings)


def replace_budget(session: Session, admin: User, budget: ChangedBudget) -> None:
    record_action(session, admin, AuditAction.CHANGE_BUDGET, SettingsGroup.BUDGET)

    save_budget(session, budget)


def find_budget(session: Session) -> Budget:
    return Budget(
        monthly_budget=find_monthly_budget(session),
        spent_this_month=find_costs_of_this_month(session),
    )
