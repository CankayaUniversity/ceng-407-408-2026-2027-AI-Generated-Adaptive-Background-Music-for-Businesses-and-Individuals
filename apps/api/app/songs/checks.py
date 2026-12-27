import re
from collections.abc import Iterator, Sequence

from app.clients.music.service import LONGEST_PROMPT
from app.songs.arrangement import write_music_prompt
from app.songs.schemas import Arrangement, DrawnRecipe, SongIdea, SongRequest

WIDEST_TEMPO_STEP = 6
FEWEST_SUPPORTING_PLAYERS = 2

TECHNICAL_WORDS = (
    "BPM",
    "major",
    "minor",
    "majör",
    "minör",
    "loop",
    "mix",
    "prompt",
    "reverb",
    "riff",
)

VOICE = re.compile(r"\b(voices?|vocals?|vocalists?|choirs?|singers?|humming)\b", re.IGNORECASE)
TECHNICAL_WORD = re.compile(rf"\b(?:{'|'.join(TECHNICAL_WORDS)})\w*", re.IGNORECASE)


def simplify(text: str) -> str:
    return text.strip().replace("İ", "I").upper()


def is_used_title(title: str, used_titles: Sequence[str]) -> bool:
    return simplify(title) in map(simplify, used_titles)


def find_faults_of_voice(arrangement: Arrangement, request: SongRequest) -> Iterator[str]:
    players = " ".join(part.instrument for part in (arrangement.lead, *arrangement.support))

    if request.instrumental and (arrangement.voice is not None or VOICE.search(players)):
        yield "voice must be null and no player is a voice, because instrumental is true"

    if not (request.instrumental or arrangement.voice or request.change):
        yield "voice must describe a voice, because instrumental is false"


def find_faults_of_form(arrangement: Arrangement, sections: int) -> Iterator[str]:
    if len(arrangement.course) != sections:
        yield f"course must have exactly {sections} steps"

    if len(write_music_prompt(arrangement)) > LONGEST_PROMPT:
        yield "the arrangement is too long, write shorter texts"


def find_faults_of_words(texts: Sequence[str]) -> Iterator[str]:
    for word in sorted({word.lower() for word in TECHNICAL_WORD.findall(" ".join(texts))}):
        yield f"the listener part has the technical word {word}"


def find_faults_of_change(arrangement: Arrangement, present_recipe: str | None) -> Iterator[str]:
    if arrangement.recipe not in (None, present_recipe):
        yield "recipe must be the recipe of present_song or null"


def find_faults_of_frame(arrangement: Arrangement, recipe: DrawnRecipe) -> Iterator[str]:
    if arrangement.lead.instrument not in recipe.leads:
        yield f"lead.instrument must be exactly {recipe.leads[0]}"

    players = {arrangement.lead.instrument, *(part.instrument for part in arrangement.support)}

    if len(arrangement.support) < FEWEST_SUPPORTING_PLAYERS:
        yield f"support needs at least {FEWEST_SUPPORTING_PLAYERS} players"

    for name in recipe.core:
        if name not in players:
            yield f"support must have {name}"

    if abs(arrangement.tempo - recipe.tempo) > WIDEST_TEMPO_STEP:
        yield f"tempo is more than {WIDEST_TEMPO_STEP} BPM away from {recipe.tempo}"


def find_faults_of_recipe(arrangement: Arrangement, request: SongRequest) -> Iterator[str]:
    recipe = next((one for one in request.recipes if one.name == arrangement.recipe), None)

    if recipe is None:
        if arrangement.recipe is not None or not request.wish:
            yield "recipe is not the exact name of a recipe in the list"

        return

    if arrangement.genre is not recipe.genre:
        yield f"genre must be {recipe.genre}, the genre of the recipe"

    if not request.wish:
        yield from find_faults_of_frame(arrangement, recipe)


def find_faults_of_title(title: str, request: SongRequest) -> Iterator[str]:
    yield from find_faults_of_words([title])

    if is_used_title(title, [song.title for song in request.recent_songs]):
        yield f"the title {title} is already the title of an earlier song"


def find_faults(idea: SongIdea, request: SongRequest) -> Iterator[str]:
    arrangement, listener = idea.arrangement, idea.listener

    yield from find_faults_of_voice(arrangement, request)
    yield from find_faults_of_form(arrangement, request.sections)
    yield from find_faults_of_words([listener.description, *listener.tags])

    if request.change is not None:
        yield from find_faults_of_change(arrangement, request.change.present_song.recipe)
    else:
        yield from find_faults_of_recipe(arrangement, request)
        yield from find_faults_of_title(listener.title, request)
