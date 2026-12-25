from collections.abc import Callable

import pytest

from app.songs import tasks
from tests.songs.samples import SampleLanguageModel, SampleMusicService


@pytest.fixture
def use_services(
    monkeypatch: pytest.MonkeyPatch,
) -> Callable[[SampleLanguageModel, SampleMusicService], None]:
    def use(language_model: SampleLanguageModel, music: SampleMusicService) -> None:
        monkeypatch.setattr(tasks, "connect_song_planner", lambda _: language_model)
        monkeypatch.setattr(tasks, "connect_music_service", lambda _: music)

    return use
