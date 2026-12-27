import re
from collections.abc import Iterator, Sequence

from app.clients.music.service import LONGEST_PROMPT
from app.songs.arrangement import write_music_prompt
from app.songs.schemas import Arrangement, SongIdea, SongRequest

WIDEST_TEMPO_STEP = 6

TECHNICAL_WORD = re.compile(r"\b(bpm|major|minor|majör|minör|loop|reverb|prompt)\b", re.IGNORECASE)


def simplify(text: str) -> str:
    return text.strip().replace("İ", "I").upper()


def has_the_same_twice(texts: Sequence[str]) -> bool:
    return len({simplify(text) for text in texts}) < len(texts)


def find_faults_of_form(idea: SongIdea, request: SongRequest) -> Iterator[str]:
    arrangement, listener = idea.arrangement, idea.listener

    if request.instrumental and arrangement.voice is not None:
        yield "voice must be null, because instrumental is true"

    if not request.instrumental and arrangement.voice is None:
        yield "voice must describe a voice, because instrumental is false"

    if len(write_music_prompt(arrangement)) > LONGEST_PROMPT:
        yield "the arrangement is too long, write shorter texts"

    if TECHNICAL_WORD.search(" ".join([listener.title, listener.description, *listener.tags])):
        yield "the listener part has a technical word"


def find_faults_of_change(arrangement: Arrangement, present_recipe: str | None) -> Iterator[str]:
    if arrangement.recipe not in (None, present_recipe):
        yield "recipe must be the recipe of present_song or null"


def find_faults_of_recipe(arrangement: Arrangement, request: SongRequest) -> Iterator[str]:
    recipe = next((one for one in request.recipes if one.name == arrangement.recipe), None)

    if recipe is None:
        if arrangement.recipe is not None or not request.wish:
            yield "recipe is not the exact name of a recipe in the list"

        return

    if arrangement.genre is not recipe.genre:
        yield f"genre must be {recipe.genre}, the genre of the recipe"

    if not request.wish and not arrangement.support:
        yield "support needs two to four instruments"

    if not request.wish and abs(arrangement.tempo - recipe.tempo) > WIDEST_TEMPO_STEP:
        yield f"tempo is more than {WIDEST_TEMPO_STEP} BPM away from {recipe.tempo}"


def find_faults_of_song(idea: SongIdea, request: SongRequest) -> Iterator[str]:
    yield from find_faults_of_form(idea, request)

    if request.change is None:
        yield from find_faults_of_recipe(idea.arrangement, request)
    else:
        yield from find_faults_of_change(idea.arrangement, request.change.present_song.recipe)


def find_faults_of_titles(ideas: Sequence[SongIdea], request: SongRequest) -> Iterator[str]:
    titles = [idea.listener.title for idea in ideas]
    recent_titles = {simplify(song.title) for song in request.recent_songs}

    if has_the_same_twice(titles):
        yield "two songs have the same title"

    if request.change is None and not recent_titles.isdisjoint(map(simplify, titles)):
        yield "a title is already in recent_songs"


def find_faults_of_set(ideas: Sequence[SongIdea], request: SongRequest) -> Iterator[str]:
    arrangements = [idea.arrangement for idea in ideas]

    if has_the_same_twice([one.recipe for one in arrangements if one.recipe]):
        yield "two songs have the same recipe"

    if has_the_same_twice([one.style for one in arrangements]):
        yield "two songs have the same style"

    if request.wish:
        return

    if has_the_same_twice([one.lead.instrument for one in arrangements]):
        yield "two songs have the same lead instrument"

    if has_the_same_twice([one.genre for one in arrangements]):
        yield "two songs have the same genre"


def find_faults(ideas: Sequence[SongIdea], request: SongRequest) -> list[str]:
    faults = [
        f"song {number}: {fault}"
        for number, idea in enumerate(ideas, start=1)
        for fault in find_faults_of_song(idea, request)
    ]

    return [*faults, *find_faults_of_titles(ideas, request), *find_faults_of_set(ideas, request)]
