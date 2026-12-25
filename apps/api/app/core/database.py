from collections.abc import Callable, Iterator
from datetime import datetime
from enum import Enum
from typing import Annotated, Any, ClassVar

import sqlalchemy as sa
from fastapi import Depends
from sqlalchemy.orm import DeclarativeBase, Session

from app.core.config import make_database_address

engine = sa.create_engine(make_database_address(), pool_pre_ping=True)


def open_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session


DatabaseSession = Annotated[Session, Depends(open_session, scope="function")]

type Connect[Service] = Callable[[Session], Service]


def count_rows[Entry](session: Session, query: sa.Select[Entry]) -> int:
    return session.scalars(sa.select(sa.func.count()).select_from(query.subquery())).one()


def list_values(choices: type[Enum]) -> list[str]:
    return [choice.value for choice in choices]


class Base(DeclarativeBase):
    metadata = sa.MetaData(
        naming_convention={
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_N_name)s_%(referred_table_name)s",
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
            "pk": "pk_%(table_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
        }
    )

    type_annotation_map: ClassVar[dict[type, sa.types.TypeEngine[Any]]] = {
        datetime: sa.DateTime(timezone=True),
        Enum: sa.Enum(Enum, native_enum=False, values_callable=list_values),
    }
