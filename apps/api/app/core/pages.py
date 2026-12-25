from collections.abc import Callable, Sequence
from datetime import datetime
from typing import Annotated

import sqlalchemy as sa
from cryptography.fernet import InvalidToken
from fastapi import Query
from pydantic import AwareDatetime, BaseModel, SecretStr, TypeAdapter
from sqlalchemy.orm import Session

from app.core.errors import WrongInput
from app.core.security import decrypt, encrypt

ROWS_ON_A_PAGE = 50

PLACE: TypeAdapter[tuple[datetime, int]] = TypeAdapter(tuple[AwareDatetime, int])

type Cursor = Annotated[str | None, Query(max_length=200)]
type Order = tuple[sa.SQLColumnExpression[datetime], sa.SQLColumnExpression[int]]


class Page[Item](BaseModel):
    items: list[Item]
    next: str | None


def write_cursor(time: datetime, number: int) -> str:
    place = PLACE.dump_json((time, number)).decode()

    return encrypt(SecretStr(place)).decode()


def read_cursor(cursor: str) -> tuple[datetime, int]:
    try:
        place = decrypt(cursor.encode())
    except InvalidToken:
        raise WrongInput from None

    return PLACE.validate_json(place.get_secret_value())


def read_page[Entry, Item](
    session: Session,
    query: sa.Select[Entry],
    order: Order,
    cursor: str | None,
    make_items: Callable[[Sequence[Entry]], list[Item]],
) -> Page[Item]:
    time, number = order

    if cursor is not None:
        query = query.where(sa.tuple_(time, number) < sa.tuple_(*read_cursor(cursor)))

    newest_first = (
        query.add_columns(time.label("page_time"), number.label("page_number"))
        .order_by(time.desc(), number.desc())
        .limit(ROWS_ON_A_PAGE + 1)
    )

    rows = session.execute(newest_first).all()
    shown = rows[:ROWS_ON_A_PAGE]
    has_more = len(rows) > ROWS_ON_A_PAGE

    return Page(
        items=make_items([row[0] for row in shown]),
        next=write_cursor(shown[-1].page_time, shown[-1].page_number) if has_more else None,
    )
