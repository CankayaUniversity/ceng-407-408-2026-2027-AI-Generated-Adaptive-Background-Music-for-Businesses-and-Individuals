from datetime import datetime

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Attempt(Base):
    __tablename__ = "attempts"

    limit_name: Mapped[str] = mapped_column(primary_key=True)
    visitor: Mapped[bytes] = mapped_column(primary_key=True)

    count: Mapped[int]
    ends_at: Mapped[datetime]
