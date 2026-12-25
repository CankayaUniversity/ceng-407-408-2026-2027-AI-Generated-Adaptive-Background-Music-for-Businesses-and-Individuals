from datetime import datetime
from uuid import UUID, uuid4

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.songs.models import Song
from app.users.models import User


class Play(Base):
    __tablename__ = "plays"

    __table_args__ = (sa.Index(None, "user_id", "played_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    public_id: Mapped[UUID] = mapped_column(unique=True, default=uuid4)
    user_id: Mapped[int] = mapped_column(sa.ForeignKey(User.id, ondelete="CASCADE"))
    song_id: Mapped[int] = mapped_column(sa.ForeignKey(Song.id, ondelete="CASCADE"), index=True)

    played_at: Mapped[datetime] = mapped_column(server_default=sa.func.now())
