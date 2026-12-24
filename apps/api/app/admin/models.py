from datetime import datetime

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

SHOWN_CHARACTERS = 4


class SavedKey(Base):
    __tablename__ = "saved_keys"

    name: Mapped[str] = mapped_column(sa.String(50), primary_key=True)

    encrypted_key: Mapped[bytes]
    last_four: Mapped[str] = mapped_column(sa.String(SHOWN_CHARACTERS))
    changed_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
