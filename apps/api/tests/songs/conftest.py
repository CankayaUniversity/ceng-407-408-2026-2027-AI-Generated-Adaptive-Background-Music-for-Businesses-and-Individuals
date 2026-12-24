from collections.abc import Callable

import pytest

from app.songs import tasks
from tests.songs.samples import SampleLanguageModel, SampleMusicService, save_music_settings


@pytest.fixture
def music_settings(empty_providers: None) -> None:
    del empty_providers

    save_music_settings(songs_at_once=3)


@pytest.fixture
def use_services(
    monkeypatch: pytest.MonkeyPatch,
) -> Callable[[SampleLanguageModel, SampleMusicService], None]:
    def use(language_model: SampleLanguageModel, music: SampleMusicService) -> None:
        monkeypatch.setattr(tasks, "connect_language_model", lambda _: language_model)
        monkeypatch.setattr(tasks, "connect_music_service", lambda _: music)

    return use
