from importlib import import_module

from app.core.logs import set_up_logs
from app.core.queue import Queue, queue

TASK_MODULES = ("app.admin.tasks", "app.core.tasks")
TASKS_AT_THE_SAME_TIME = 4


def main() -> None:
    set_up_logs()

    for module in TASK_MODULES:
        import_module(module)

    queue.run_worker(queues=list(Queue), concurrency=TASKS_AT_THE_SAME_TIME)


if __name__ == "__main__":
    main()
