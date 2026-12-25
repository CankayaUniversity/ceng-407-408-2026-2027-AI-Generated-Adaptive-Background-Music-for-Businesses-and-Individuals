from sqlalchemy.orm import Session

from app.core.config import TIME_ZONE
from app.core.database import engine
from app.core.queue import NIGHTLY_CRON, Queue, queue
from app.playlists.service import remove_old_playlists


@queue.periodic(cron=NIGHTLY_CRON, tzinfo=TIME_ZONE)
@queue.task(queue=Queue.CARE, queueing_lock="delete_old_playlists")
def delete_old_playlists(timestamp: int) -> None:
    del timestamp

    with Session(engine) as session:
        remove_old_playlists(session)
