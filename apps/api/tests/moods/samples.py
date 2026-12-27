import json
from io import BytesIO

import sqlalchemy as sa
from PIL import Image
from sqlalchemy.orm import Session

from app.clients.language_model.service import Question
from app.core.database import engine
from app.main import app
from app.moods.models import RoomMood
from app.moods.router import choose_language_model, choose_photo_reader
from app.moods.schemas import Activity, Mood, MoodSource
from app.users.models import User
from tests.samples import save

MOOD = {
    "place": "neighbourhood café",
    "valence": 0.4,
    "texture": -0.6,
    "energy": -0.3,
    "activity": "quiet",
    "name": "Warm calm",
    "summary": "A small cafe with warm light.",
    "tags": ["warm", "calm"],
}

OWNER_OF_THE_CAMERA = "Kule Kahve Camera"
IMAGE_DESCRIPTION = 0x010E


def answer_with(**changes: object) -> str:
    return json.dumps(MOOD | changes)


def count_open_connections() -> int:
    pool = engine.pool

    assert isinstance(pool, sa.QueuePool)

    return pool.checkedout()


class SampleModel:
    service = "example"
    model = "example-1"

    def __init__(self, *answers: str | Exception) -> None:
        self.answers = list(answers)
        self.requests: list[tuple[str, str | bytes]] = []
        self.open_connections: list[int] = []

    def answer(self, question: Question, content: str | bytes) -> str:
        self.requests.append((question.instructions, content))
        self.open_connections.append(count_open_connections())

        answer = self.answers.pop(0)

        if isinstance(answer, Exception):
            raise answer

        return answer

    def ask_about_photo(self, question: Question, photo: bytes) -> str:
        return self.answer(question, photo)

    def ask_about_text(self, question: Question, text: str) -> str:
        return self.answer(question, text)


def use_model(*answers: str | Exception) -> SampleModel:
    model = SampleModel(*answers)

    for choose in (choose_photo_reader, choose_language_model):
        app.dependency_overrides[choose] = lambda: lambda _: model

    return model


def make_photo() -> bytes:
    exif = Image.Exif()
    exif[IMAGE_DESCRIPTION] = OWNER_OF_THE_CAMERA

    photo = BytesIO()
    Image.new("RGB", (64, 64), "orange").save(photo, format="JPEG", exif=exif)

    return photo.getvalue()


def add_mood(user: User, **values: object) -> RoomMood:
    mood = Mood.model_validate(MOOD).model_dump()

    return save(RoomMood(**(mood | {"user_id": user.id, "source": MoodSource.PHOTO} | values)))


def find_activities(user: User) -> list[Activity]:
    query = sa.select(RoomMood.activity).where(RoomMood.user_id == user.id).order_by(RoomMood.id)

    with Session(engine) as session:
        return list(session.scalars(query))
