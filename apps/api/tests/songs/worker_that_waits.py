import multiprocessing
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from time import sleep

from app.songs import tasks
from app.worker import main
from tests.songs.samples import SampleLanguageModel, SampleMusicService, wait_until


def work_until_killed(requests_file: Path) -> None:
    def record_and_wait() -> None:
        with requests_file.open("a", encoding="utf-8") as file:
            file.write("request\n")

        sleep(120)

    language_model = SampleLanguageModel()
    music = SampleMusicService(before_answer=record_and_wait)

    vars(tasks)["connect_language_model"] = lambda _: language_model
    vars(tasks)["connect_music_service"] = lambda _: music

    main()


@contextmanager
def kill_worker_after_the_paid_request(requests_file: Path) -> Iterator[None]:
    process = multiprocessing.get_context("spawn").Process(
        target=work_until_killed, args=(requests_file,)
    )
    process.start()

    try:
        wait_until(requests_file.exists)

        yield
    finally:
        process.kill()
        process.join()
