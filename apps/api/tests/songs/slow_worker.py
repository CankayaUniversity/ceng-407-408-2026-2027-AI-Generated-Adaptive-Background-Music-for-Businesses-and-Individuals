import multiprocessing
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from time import sleep

from app.songs import tasks
from app.worker import main
from tests.samples import wait_until
from tests.songs.samples import SampleLanguageModel, SampleMusicService


def work_slowly(requests_file: Path, seconds: int) -> None:
    def record_and_wait() -> None:
        with requests_file.open("a", encoding="utf-8") as file:
            file.write("request\n")

        sleep(seconds)

    language_model = SampleLanguageModel()
    music = SampleMusicService(before_answer=record_and_wait)

    vars(tasks)["connect_song_planner"] = lambda _: language_model
    vars(tasks)["connect_music_service"] = lambda _: music

    main()


@contextmanager
def start_slow_worker(
    requests_file: Path, seconds: int = 120
) -> Iterator[multiprocessing.process.BaseProcess]:
    process = multiprocessing.get_context("spawn").Process(
        target=work_slowly, args=(requests_file, seconds)
    )
    process.start()

    try:
        wait_until(requests_file.exists)

        yield process
    finally:
        process.kill()
        process.join()
