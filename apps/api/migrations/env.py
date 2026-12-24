from alembic import context
from alembic.runtime.environment import NameFilterParentNames, NameFilterType

from app.core.database import Base, engine
from app.core.logs import set_up_logs
from app.core.modules import import_modules

set_up_logs()
import_modules("models.py")


def is_our_own(name: str | None, kind: NameFilterType, _: NameFilterParentNames) -> bool:
    return not (kind == "table" and name is not None and name.startswith("procrastinate_"))


with engine.connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        include_name=is_our_own,
        transaction_per_migration=True,
    )

    with context.begin_transaction():
        context.run_migrations()
