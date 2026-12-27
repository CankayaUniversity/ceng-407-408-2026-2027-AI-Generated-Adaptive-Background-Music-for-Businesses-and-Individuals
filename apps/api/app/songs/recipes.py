from collections import Counter
from collections.abc import Collection, Sequence
from itertools import islice
from math import hypot
from pathlib import Path
from secrets import SystemRandom
from typing import Annotated

from pydantic import AfterValidator, Field, TypeAdapter

from app.core.schemas import Input
from app.moods.schemas import Score, Scores
from app.songs.schemas import DrawnRecipe, Genre, RecentSong, RecipeName, Tempo

RECIPES_IN_A_DRAW = 7

WEIGHT_OF_A_FAVOURITE = 0.3
WEIGHT_OF_A_RECENT_GENRE = 0.12

TEMPO_PLAY = 3

DICE = SystemRandom()


class WrongOrder(ValueError):
    pass


def check_order[Number: (int, float)](borders: tuple[Number, Number]) -> tuple[Number, Number]:
    lowest, highest = borders

    if lowest >= highest:
        raise WrongOrder

    return borders


type ScoreRange = Annotated[tuple[Score, Score], AfterValidator(check_order)]
type TempoRange = Annotated[tuple[Tempo, Tempo], AfterValidator(check_order)]
type Choices = Annotated[list[str], Field(min_length=2)]


class Recipe(Input):
    genre: Genre
    name: RecipeName
    tempo: TempoRange

    valence: ScoreRange
    energy: ScoreRange
    texture: ScoreRange

    rhythm: str
    bright: Choices
    dark: Choices
    leads: Choices
    support: Choices
    sound: str
    avoid: Choices


RECIPES = TypeAdapter(list[Recipe]).validate_json(
    (Path(__file__).parent / "recipes.json").read_bytes()
)


def find_gap(score: float, borders: tuple[float, float]) -> float:
    lowest, highest = borders

    return max(lowest - score, 0, score - highest)


def measure_distance(recipe: Recipe, mood: Scores) -> float:
    return hypot(
        find_gap(mood.valence, recipe.valence),
        find_gap(mood.energy, recipe.energy),
        find_gap(mood.texture, recipe.texture),
    )


def choose_tempo(recipe: Recipe, energy: float) -> int:
    slowest, fastest = recipe.tempo
    calmest, liveliest = recipe.energy

    share = (energy - calmest) / (liveliest - calmest)
    tempo = slowest + share * (fastest - slowest) + DICE.randint(-TEMPO_PLAY, TEMPO_PLAY)

    return round(min(max(tempo, slowest), fastest))


def choose_harmony(recipe: Recipe, valence: float) -> str:
    is_bright = valence > DICE.uniform(-1, 1)

    return DICE.choice(recipe.bright if is_bright else recipe.dark)


def prepare_recipe(recipe: Recipe, mood: Scores) -> DrawnRecipe:
    return DrawnRecipe(
        name=recipe.name,
        genre=recipe.genre,
        tempo=choose_tempo(recipe, mood.energy),
        rhythm=recipe.rhythm,
        harmony=choose_harmony(recipe, mood.valence),
        leads=DICE.sample(recipe.leads, len(recipe.leads)),
        support=DICE.sample(recipe.support, len(recipe.support)),
        sound=recipe.sound,
        avoid=recipe.avoid,
    )


def rank_recipes(
    mood: Scores, recent_songs: Sequence[RecentSong], favourite_genres: Collection[Genre]
) -> list[Recipe]:
    used_recipes = {song.recipe for song in recent_songs}
    used_genres = Counter(song.genre for song in recent_songs)

    def measure(recipe: Recipe) -> float:
        return (
            measure_distance(recipe, mood)
            + WEIGHT_OF_A_RECENT_GENRE * used_genres[recipe.genre]
            - WEIGHT_OF_A_FAVOURITE * (recipe.genre in favourite_genres)
        )

    mixed = DICE.sample(RECIPES, len(RECIPES))

    return sorted((recipe for recipe in mixed if recipe.name not in used_recipes), key=measure)


def find_first_of_each_genre(ranked: Sequence[Recipe]) -> list[Recipe]:
    first = dict[Genre, Recipe]()

    for recipe in ranked:
        first.setdefault(recipe.genre, recipe)

    return list(first.values())


def draw_recipes(
    mood: Scores,
    wish: str,
    recent_songs: Sequence[RecentSong],
    favourite_genres: Collection[Genre],
) -> list[DrawnRecipe]:
    ranked = rank_recipes(mood, recent_songs, favourite_genres)

    if not wish:
        ranked = list(islice(find_first_of_each_genre(ranked), RECIPES_IN_A_DRAW))

    return [prepare_recipe(recipe, mood) for recipe in ranked]
