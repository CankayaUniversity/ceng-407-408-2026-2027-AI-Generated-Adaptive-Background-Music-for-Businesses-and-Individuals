from app.plans import tasks as plan_tasks
from app.songs import tasks as song_tasks
from app.worker import main
from tests.browser.services import SampleMusicService, SamplePlanner


def work_with_samples() -> None:
    vars(plan_tasks)["connect_song_planner"] = lambda _: SamplePlanner()
    vars(song_tasks)["connect_song_planner"] = lambda _: SamplePlanner()
    vars(song_tasks)["connect_music_service"] = lambda _: SampleMusicService()

    main()


if __name__ == "__main__":
    work_with_samples()
