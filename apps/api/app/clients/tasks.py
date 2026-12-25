from app.clients import files
from app.core.config import TIME_ZONE
from app.core.queue import NIGHTLY_CRON, Queue, queue


@queue.task(queue=Queue.CARE)
def delete_unused_files() -> None:
    files.delete_files_without_a_row()


@queue.periodic(cron=NIGHTLY_CRON, tzinfo=TIME_ZONE)
@queue.task(queue=Queue.CARE, queueing_lock="delete_unused_files_again")
def delete_unused_files_again(timestamp: int) -> None:
    del timestamp

    files.delete_files_without_a_row()
