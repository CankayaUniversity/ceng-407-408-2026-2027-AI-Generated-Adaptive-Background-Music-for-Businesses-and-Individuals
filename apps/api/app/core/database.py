from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import make_database_address

engine = create_engine(make_database_address())


class Base(DeclarativeBase):
    pass
