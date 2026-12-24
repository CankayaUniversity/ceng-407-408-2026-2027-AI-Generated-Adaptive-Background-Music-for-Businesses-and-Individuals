from app.core.logs import set_up_logs
from app.core.modules import import_modules
from app.core.queue import TASKS_AT_THE_SAME_TIME, Queue, queue


def main() -> None:
    set_up_logs()
    import_modules("tasks.py")

    queue.run_worker(queues=list(Queue), concurrency=TASKS_AT_THE_SAME_TIME)


if __name__ == "__main__":
    main()
