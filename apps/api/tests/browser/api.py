from app.admin.connection import Connections, find_connections
from app.main import app
from app.moods.router import choose_language_model, choose_photo_reader
from tests.browser.services import SampleMoodReader, SampleTester

__all__ = ["app"]


def find_sample_connections() -> Connections:
    return Connections(
        photo=lambda _: SampleTester(),
        text=lambda _: SampleTester(),
        music=lambda _: SampleTester(),
    )


for choose in (choose_photo_reader, choose_language_model):
    app.dependency_overrides[choose] = lambda: lambda _: SampleMoodReader()

app.dependency_overrides[find_connections] = find_sample_connections
