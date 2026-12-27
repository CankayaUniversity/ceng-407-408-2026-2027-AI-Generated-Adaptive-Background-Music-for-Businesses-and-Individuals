from collections import Counter
from collections.abc import Callable, Collection, Sequence
from dataclasses import dataclass
from itertools import cycle
from math import hypot
from pathlib import Path
from secrets import SystemRandom
from typing import Annotated

from pydantic import AfterValidator, Field, TypeAdapter

from app.core.schemas import Input
from app.moods.schemas import Score, Scores
from app.songs.schemas import RECENT_SONGS, DrawnRecipe, Genre, RecentSong, RecipeName, Tempo

WEIGHT_OF_ENERGY = 1.5
WEIGHT_OF_A_FAVOURITE = 0.3
WEIGHT_OF_A_USED_RECIPE = 0.8
WEIGHT_OF_A_RECENT_GENRE = 0.08
WEIGHT_OF_THE_SAME_GENRE = 0.6
WEIGHT_OF_THE_SAME_GENRE_IN_A_KNOWN_PLACE = 0.06
WEIGHT_OF_A_LOWER_RANK = 0.05
WEIGHT_OF_ANOTHER_PLACE = 10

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
    core: Annotated[list[str], Field(min_length=1, max_length=3)]
    support: Choices
    sound: str
    avoid: Choices


@dataclass(frozen=True)
class RecipeHints:
    recent_songs: Sequence[RecentSong]
    fitting_recipes: Sequence[RecipeName]

    @property
    def weight_of_the_same_genre(self) -> float:
        if self.fitting_recipes:
            return WEIGHT_OF_THE_SAME_GENRE_IN_A_KNOWN_PLACE

        return WEIGHT_OF_THE_SAME_GENRE


type Measure = Callable[[Recipe], float]

RECIPES = TypeAdapter(list[Recipe]).validate_json(
    (Path(__file__).parent / "recipes.json").read_bytes()
)


def find_gap(score: float, borders: tuple[float, float]) -> float:
    lowest, highest = borders

    return max(lowest - score, 0, score - highest)


def measure_distance(recipe: Recipe, mood: Scores) -> float:
    return hypot(
        find_gap(mood.valence, recipe.valence),
        find_gap(mood.energy, recipe.energy) * WEIGHT_OF_ENERGY,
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


def measure_freshness(recent_songs: Sequence[RecentSong]) -> dict[str | None, float]:
    from_newest = enumerate(recent_songs)

    return {song.recipe: 1 - place / RECENT_SONGS for place, song in reversed(list(from_newest))}


def make_measure(mood: Scores, favourite_genres: Collection[Genre], hints: RecipeHints) -> Measure:
    songs_of_genre = Counter(song.genre for song in hints.recent_songs)
    freshness = measure_freshness(hints.recent_songs)
    ranks = {name: rank for rank, name in enumerate(hints.fitting_recipes)}

    def measure_fit(recipe: Recipe) -> float:
        if recipe.name in ranks:
            return WEIGHT_OF_A_LOWER_RANK * ranks[recipe.name]

        return WEIGHT_OF_ANOTHER_PLACE + measure_distance(recipe, mood)

    def measure(recipe: Recipe) -> float:
        return (
            measure_fit(recipe)
            + WEIGHT_OF_A_USED_RECIPE * freshness.get(recipe.name, 0)
            + WEIGHT_OF_A_RECENT_GENRE * songs_of_genre[recipe.genre]
            - WEIGHT_OF_A_FAVOURITE * (recipe.genre in favourite_genres)
        )

    return measure


def deal_one_recipe_each(
    measure: Measure, weight_of_the_same_genre: float, songs: int
) -> list[Recipe]:
    left = DICE.sample(RECIPES, len(RECIPES))
    dealt_genres = Counter[Genre]()
    dealt = list[Recipe]()

    def measure_in_set(recipe: Recipe) -> float:
        return measure(recipe) + weight_of_the_same_genre * dealt_genres[recipe.genre]

    for _ in range(songs):
        recipe = min(left, key=measure_in_set)

        left.remove(recipe)
        dealt_genres[recipe.genre] += 1
        dealt.append(recipe)

    return dealt


def group_by_genre(ranked: Sequence[Recipe]) -> list[list[Recipe]]:
    groups = dict[Genre, list[Recipe]]()

    for recipe in ranked:
        groups.setdefault(recipe.genre, []).append(recipe)

    return list(groups.values())


def add_all_genres(measure: Measure, firsts: Sequence[Recipe]) -> list[list[Recipe]]:
    mixed = DICE.sample(RECIPES, len(RECIPES))
    others = [recipe for recipe in sorted(mixed, key=measure) if recipe not in firsts]
    of_genre = {group[0].genre: cycle(group) for group in group_by_genre([*others, *firsts])}

    return [
        [first, *(next(recipes) for genre, recipes in of_genre.items() if genre is not first.genre)]
        for first in firsts
    ]


class LeadDealer:
    def __init__(self, recent_songs: Sequence[RecentSong]) -> None:
        self.recent = Counter(song.lead for song in recent_songs)
        self.dealt = Counter[str]()

    def deal(self, leads: Sequence[str]) -> list[str]:
        mixed = DICE.sample(leads, len(leads))
        ordered = sorted(mixed, key=lambda lead: (self.dealt[lead], self.recent[lead]))

        self.dealt[ordered[0]] += 1

        return ordered


def prepare_recipe(recipe: Recipe, mood: Scores, leads: list[str]) -> DrawnRecipe:
    return DrawnRecipe(
        name=recipe.name,
        genre=recipe.genre,
        tempo=choose_tempo(recipe, mood.energy),
        rhythm=recipe.rhythm,
        harmony=choose_harmony(recipe, mood.valence),
        leads=leads,
        core=recipe.core,
        support=DICE.sample(recipe.support, len(recipe.support)),
        sound=recipe.sound,
        avoid=recipe.avoid,
    )


def draw_recipes(
    mood: Scores,
    wish: str,
    favourite_genres: Collection[Genre],
    hints: RecipeHints,
    songs: int,
) -> list[list[DrawnRecipe]]:
    measure = make_measure(mood, favourite_genres, hints)
    dealt = deal_one_recipe_each(measure, hints.weight_of_the_same_genre, songs)
    hands = add_all_genres(measure, dealt) if wish else [[recipe] for recipe in dealt]
    dealer = LeadDealer(hints.recent_songs)

    return [
        [
            prepare_recipe(recipe, mood, leads if wish else leads[:1])
            for recipe in hand
            for leads in [dealer.deal(recipe.leads)]
        ]
        for hand in hands
    ]
