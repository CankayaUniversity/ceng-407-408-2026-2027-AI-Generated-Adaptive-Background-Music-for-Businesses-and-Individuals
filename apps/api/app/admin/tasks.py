from sqlalchemy.orm import Session

from app.admin.service import encrypt_keys_again
from app.core.config import TIME_ZONE
from app.core.database import engine
from app.core.queue import NIGHTLY_CRON, Queue, queue


@queue.periodic(cron=NIGHTLY_CRON, tzinfo=TIME_ZONE)
@queue.task(queue=Queue.CARE, queueing_lock="encrypt_saved_keys_again")
def encrypt_saved_keys_again(timestamp: int) -> None:
    del timestamp

    with Session(engine) as session:
        encrypt_keys_again(session)
