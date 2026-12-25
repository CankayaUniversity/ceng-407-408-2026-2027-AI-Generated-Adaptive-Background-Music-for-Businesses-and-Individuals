from procrastinate import RetryStrategy

from app.admin.mail import connect_mail_sender
from app.auth import mails
from app.auth.care import delete_ended_rows
from app.clients.mail import MailUnavailable
from app.core.config import TIME_ZONE
from app.core.queue import NIGHTLY_CRON, Queue, queue

MOST_REPEATS = 2
SECONDS_BETWEEN_TRIES = 60

TRY_LATER = RetryStrategy(
    max_attempts=MOST_REPEATS, wait=SECONDS_BETWEEN_TRIES, retry_exceptions=[MailUnavailable]
)


@queue.task(queue=Queue.MAIL, retry=TRY_LATER)
def send_waiting_mail(*, mail_id: int) -> None:
    mails.send_mail(connect_mail_sender, mail_id)


@queue.periodic(cron=NIGHTLY_CRON, tzinfo=TIME_ZONE)
@queue.task(queue=Queue.CARE, queueing_lock="delete_ended_links_and_sessions")
def delete_ended_links_and_sessions(timestamp: int) -> None:
    del timestamp

    delete_ended_rows()
