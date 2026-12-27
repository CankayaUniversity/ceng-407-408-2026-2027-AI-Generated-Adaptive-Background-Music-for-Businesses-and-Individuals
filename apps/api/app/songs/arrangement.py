from collections.abc import Sequence
from typing import Any, TypedDict

from app.core.database import Base
from app.songs.schemas import Arrangement, Genre, Part, SongIdea

VOICES = ("vocals", "choir", "humming")


class Music(TypedDict):
    description: str
    genre: Genre
    tempo: int
    sound_tags: list[str]
    recipe: str | None
    lead: str | None
    prompt: str


def clean(text: str) -> str:
    return text.rstrip(". ")


def write_part(part: Part) -> str:
    return f"{part.instrument}, {clean(part.playing)}"


def write_support(parts: Sequence[Part]) -> str:
    if not parts:
        return "No other instrument plays"

    return f"With: {'; '.join(map(write_part, parts))}"


def write_course(steps: Sequence[str]) -> str:
    first, *middle, last = map(clean, steps)

    return ". ".join([f"Start with this: {first}", *middle, f"At the end: {last}"])


def write_music_prompt(arrangement: Arrangement) -> str:
    style = f"{clean(arrangement.style)}, {arrangement.tempo} BPM"

    if arrangement.voice is None:
        opening, unwanted = f"Instrumental only. {style}", [*VOICES, *arrangement.avoid]
    else:
        opening, unwanted = f"{style}.\nVoice: {clean(arrangement.voice)}", arrangement.avoid

    lines = [
        opening,
        f"Mood: {clean(arrangement.mood)}",
        f"Rhythm: {clean(arrangement.rhythm)}",
        f"Harmony: {clean(arrangement.harmony)}",
        f"Lead: {write_part(arrangement.lead)}",
        write_support(arrangement.support),
        f"Sound: {clean(arrangement.sound)}",
        f"Course: {write_course(arrangement.course)}",
        f"Leave out: {', '.join(dict.fromkeys(map(clean, unwanted)))}",
    ]

    return "".join(f"{line}.\n" for line in lines).strip()


def read_music(idea: SongIdea) -> Music:
    arrangement, listener = idea.arrangement, idea.listener

    return Music(
        description=listener.description,
        genre=arrangement.genre,
        tempo=arrangement.tempo,
        sound_tags=listener.tags,
        recipe=arrangement.recipe,
        lead=arrangement.lead.instrument,
        prompt=write_music_prompt(arrangement),
    )


def copy_music(source: Base) -> dict[str, Any]:
    return {name: getattr(source, name) for name in Music.__required_keys__}
