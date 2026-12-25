import asyncio
from datetime import timedelta

from procrastinate.jobs import Status

from app.core.config import TIME_ZONE
from app.core.limits import delete_old_attempts
from app.core.queue import (
    CARE_CRON,
    NIGHTLY_CRON,
    SECONDS_WITHOUT_A_SIGN_OF_LIFE,
    Queue,
    queue,
)

HOURS_TO_KEEP_FINISHED_TASKS = timedelta(days=7) // timedelta(hours=1)
ATTEMPT_LIMIT = 3


@queue.periodic(cron=NIGHTLY_CRON, tzinfo=TIME_ZONE)
@queue.task(queue=Queue.CARE, queueing_lock="clean_up")
async def clean_up(timestamp: int) -> None:
    del timestamp

    await queue.job_manager.delete_old_jobs(
        nb_hours=HOURS_TO_KEEP_FINISHED_TASKS,
        include_failed=True,
        include_cancelled=True,
        include_aborted=True,
    )

    await asyncio.to_thread(delete_old_attempts)


@queue.periodic(cron=CARE_CRON)
@queue.task(queue=Queue.CARE, queueing_lock="run_lost_tasks_again")
async def run_lost_tasks_again(timestamp: int) -> None:
    del timestamp

    lost_tasks = await queue.job_manager.get_stalled_jobs(
        seconds_since_heartbeat=SECONDS_WITHOUT_A_SIGN_OF_LIFE
    )

    for lost_task in lost_tasks:
        attempts_with_the_lost_one = lost_task.attempts + 1

        if attempts_with_the_lost_one < ATTEMPT_LIMIT:
            await queue.job_manager.retry_job(lost_task)
        else:
            await queue.job_manager.finish_job(lost_task, Status.FAILED, delete_job=False)
