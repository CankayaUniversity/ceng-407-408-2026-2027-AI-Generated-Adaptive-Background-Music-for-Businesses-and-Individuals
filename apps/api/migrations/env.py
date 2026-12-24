from importlib import import_module
from pathlib import Path

from alembic import context
from alembic.runtime.environment import NameFilterParentNames, NameFilterType

from app.core.database import Base, engine
from app.core.logs import set_up_logs

set_up_logs()

API_FOLDER = Path(__file__).parents[1]


def import_all_models() -> None:
    for file in sorted((API_FOLDER / "app").rglob("models.py")):
        import_module(".".join(file.relative_to(API_FOLDER).with_suffix("").parts))


def is_our_own(name: str | None, kind: NameFilterType, _: NameFilterParentNames) -> bool:
    return not (kind == "table" and name is not None and name.startswith("procrastinate_"))


import_all_models()

with engine.connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        include_name=is_our_own,
        transaction_per_migration=True,
    )

    with context.begin_transaction():
        context.run_migrations()
