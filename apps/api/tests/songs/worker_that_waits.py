from pathlib import Path
from time import sleep

from app.songs import tasks
from app.worker import main
from tests.songs.samples import SampleLanguageModel, SampleMusicService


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
