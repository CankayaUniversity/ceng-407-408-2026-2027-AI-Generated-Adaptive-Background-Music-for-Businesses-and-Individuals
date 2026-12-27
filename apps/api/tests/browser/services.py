import base64
import json
from decimal import Decimal
from io import BytesIO
from itertools import count
from pathlib import Path
from time import sleep
from typing import Any
from uuid import uuid4

from PIL import Image

from app.admin.connection import COLOURS, RESULT
from app.clients.music.service import MadeSong, MusicAccount

FOLDER = Path(__file__).parent

LOOP = (FOLDER / "music.mp3").read_bytes()
ANSWERS = json.loads((FOLDER / "answers.json").read_text(encoding="utf-8"))
ANSWER_NUMBERS = count()

KILOBITS_PER_SECOND = 64
BYTES_IN_A_FRAME = 192

SECONDS_FOR_AN_ANSWER = 1
SECONDS_FOR_A_SONG = 4

ROOM = {"valence": 0.4, "texture": -0.6, "energy": -0.3, "activity": "quiet"}


def make_music(length_ms: int) -> bytes:
    length = length_ms * KILOBITS_PER_SECOND // 8
    whole_frames = length - length % BYTES_IN_A_FRAME

    return (LOOP * (length // len(LOOP) + 1))[:whole_frames]


def find_language(instructions: str) -> str:
    return "tr" if "in Turkish" in instructions else "en"


def find_colour(picture_url: str) -> str:
    content = base64.b64decode(picture_url.partition(",")[2])

    with Image.open(BytesIO(content)) as picture:
        colour = picture.convert("RGB").getpixel((0, 0))

    return next(name for name, value in COLOURS.items() if value == colour)


class SampleTester:
    service = "example"
    model = "example-1"

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        del instructions

        return json.dumps({"answer": find_colour(photo_url)})

    def ask_about_text(self, instructions: str, text: str) -> str:
        del instructions, text

        return json.dumps({"answer": RESULT})

    def read_account(self) -> MusicAccount:
        return MusicAccount(plan="creator, active", can_make_songs=True)


class SampleMoodReader:
    service = "example"
    model = "example-1"

    def ask_about_photo(self, instructions: str, photo_url: str) -> str:
        assert photo_url

        sleep(SECONDS_FOR_AN_ANSWER)

        return json.dumps(ROOM | ANSWERS["room"][find_language(instructions)])

    def ask_about_text(self, instructions: str, text: str) -> str:
        assert text

        sleep(SECONDS_FOR_AN_ANSWER)

        return json.dumps(ROOM | ANSWERS["room"][find_language(instructions)] | {"result": "mood"})


def write_listener_part(language: str, answer_number: int) -> dict[str, Any]:
    earlier_rounds, idea_number = divmod(answer_number, len(ANSWERS["ideas"]))
    words: dict[str, Any] = ANSWERS["ideas"][idea_number][language]
    title = words["title"] if earlier_rounds == 0 else f"{words['title']} {earlier_rounds + 1}"

    return words | {"title": title}


def find_recipe(question: dict[str, Any]) -> dict[str, Any]:
    if "change" not in question:
        recipe: dict[str, Any] = question["recipes"][0]

        return recipe

    present_song = question["change"]["present_song"]

    return {
        "genre": present_song["genre"],
        "name": present_song.get("recipe"),
        "tempo": present_song["tempo"],
        "rhythm": "slow 4/4",
        "harmony": "major",
        "leads": ["piano"],
        "core": ["cello"],
        "support": ["double bass"],
        "sound": "warm",
        "avoid": ["loud drums", "synths", "strings"],
    }


def make_arrangement(recipe: dict[str, Any], question: dict[str, Any]) -> dict[str, Any]:
    [lead, *_] = recipe["leads"]
    others = [name for name in (*recipe["core"], *recipe["support"]) if name != lead]

    return {
        "genre": recipe["genre"],
        "recipe": recipe["name"],
        "style": recipe["name"],
        "tempo": recipe["tempo"],
        "mood": "calm",
        "rhythm": recipe["rhythm"],
        "harmony": recipe["harmony"],
        "lead": {"instrument": lead, "playing": "short phrases"},
        "support": [{"instrument": name, "playing": "long notes"} for name in others[:4]],
        "voice": None if question["instrumental"] else "a low voice",
        "sound": recipe["sound"],
        "course": [f"part {number}" for number in range(question["sections"])],
        "avoid": recipe["avoid"],
    }


class SamplePlanner:
    service = "example"
    model = "example-1"

    def ask_about_text(self, instructions: str, text: str) -> str:
        sleep(SECONDS_FOR_AN_ANSWER)

        question = json.loads(text)

        return json.dumps(
            {
                "result": "plan",
                "arrangement": make_arrangement(find_recipe(question), question),
                "listener": write_listener_part(find_language(instructions), next(ANSWER_NUMBERS)),
            }
        )


class SampleMusicService:
    name = "example"
    model = "music-1"
    kilobits_per_second = KILOBITS_PER_SECOND

    def find_price(self, length_ms: int) -> Decimal:
        return Decimal("0.15") * length_ms / 60_000

    def make_song(self, prompt: str, length_ms: int, *, instrumental: bool) -> MadeSong:
        assert prompt
        assert isinstance(instrumental, bool)

        sleep(SECONDS_FOR_A_SONG)

        return MadeSong(service_id=uuid4().hex, audio=make_music(length_ms))
