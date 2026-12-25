import asyncio
import signal
from collections.abc import Sequence

from app.core.logs import set_up_logs
from app.core.modules import import_modules
from app.core.queue import (
    MOST_SONGS_AT_ONCE,
    OTHER_TASKS_AT_THE_SAME_TIME,
    Queue,
    queue,
)

STOP_SIGNALS = (signal.SIGINT, signal.SIGTERM)
OTHER_QUEUES = [name for name in Queue if name is not Queue.MUSIC]


def stop_after_a_signal(workers: Sequence[asyncio.Task[None]]) -> None:
    loop = asyncio.get_running_loop()

    def stop() -> None:
        for name in STOP_SIGNALS:
            loop.remove_signal_handler(name)

        for worker in workers:
            worker.cancel()

    for name in STOP_SIGNALS:
        loop.add_signal_handler(name, stop)


async def start_worker(queues: Sequence[Queue], tasks_at_the_same_time: int) -> None:
    await queue.run_worker_async(
        queues=queues, concurrency=tasks_at_the_same_time, install_signal_handlers=False
    )


async def do_tasks() -> None:
    async with queue.open_async(), asyncio.TaskGroup() as workers:
        songs = workers.create_task(start_worker([Queue.MUSIC], MOST_SONGS_AT_ONCE))
        others = workers.create_task(start_worker(OTHER_QUEUES, OTHER_TASKS_AT_THE_SAME_TIME))

        stop_after_a_signal([songs, others])


def main() -> None:
    set_up_logs()
    import_modules("tasks.py")

    asyncio.run(do_tasks())


if __name__ == "__main__":
    main()
