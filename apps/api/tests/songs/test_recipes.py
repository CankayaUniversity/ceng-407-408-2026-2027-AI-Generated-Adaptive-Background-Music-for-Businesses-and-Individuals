from itertools import product

import pytest

from app.moods.schemas import Scores
from app.songs.recipes import (
    RECIPES,
    RECIPES_IN_A_DRAW,
    Recipe,
    choose_harmony,
    choose_tempo,
    draw_recipes,
    measure_distance,
)
from app.songs.schemas import RECENT_SONGS, DrawnRecipe, Genre, RecentSong
from app.users.styles import ARTISTS

SONGS_OF_A_PLAN = 5

CAFE = Scores(valence=0.4, texture=-0.6, energy=-0.3)
CLUB = Scores(valence=0.7, texture=0.8, energy=0.9)

CORNERS = [
    Scores(valence=valence, texture=texture, energy=energy)
    for valence, texture, energy in product((-1, 0, 1), repeat=3)
]


def remember(drawn: list[DrawnRecipe]) -> list[RecentSong]:
    return [
        RecentSong(title=recipe.name, genre=recipe.genre, recipe=recipe.name, lead=recipe.leads[0])
        for recipe in drawn
    ]


def draw_plans(mood: Scores, count: int) -> list[list[DrawnRecipe]]:
    plans: list[list[DrawnRecipe]] = []
    recent_songs: list[RecentSong] = []

    for _ in range(count):
        plan = draw_recipes(mood, "", recent_songs, [])[:SONGS_OF_A_PLAN]

        plans.append(plan)
        recent_songs = [*remember(plan), *recent_songs][:RECENT_SONGS]

    return plans


def test_each_genre_has_several_recipes_with_their_own_names() -> None:
    names = [recipe.name for recipe in RECIPES]

    assert len(set(names)) == len(names)
    assert all(sum(one.genre is genre for one in RECIPES) >= 4 for genre in Genre)


def test_no_recipe_has_the_name_of_an_artist() -> None:
    words = " ".join(recipe.model_dump_json() for recipe in RECIPES).lower()

    assert [one.name for one in ARTISTS.values() if one.name.lower() in words] == []


@pytest.mark.parametrize("mood", CORNERS)
def test_each_mood_gets_recipes_of_different_genres(mood: Scores) -> None:
    drawn = draw_recipes(mood, "", [], [])

    assert len(drawn) == len({recipe.genre for recipe in drawn}) == RECIPES_IN_A_DRAW


def test_the_recipes_fit_the_mood() -> None:
    far = {recipe.name for recipe in RECIPES if measure_distance(recipe, CAFE) > 0.3}

    assert far
    assert all(far.isdisjoint(one.name for one in draw_recipes(CAFE, "", [], [])) for _ in range(9))


@pytest.mark.parametrize("mood", [CAFE, CLUB])
def test_four_plans_in_a_row_have_twenty_different_recipes(mood: Scores) -> None:
    names = [recipe.name for plan in draw_plans(mood, 4) for recipe in plan]

    assert len(names) == len(set(names)) == RECENT_SONGS


@pytest.mark.parametrize("mood", [CAFE, CLUB])
def test_four_plans_in_a_row_visit_most_genres(mood: Scores) -> None:
    genres = {recipe.genre for plan in draw_plans(mood, 4) for recipe in plan}

    assert len(genres) >= 9


@pytest.mark.parametrize("genre", Genre)
def test_a_favourite_genre_comes_when_it_is_near(genre: Genre) -> None:
    near = next(recipe for recipe in RECIPES if recipe.genre is genre)
    mood = Scores(valence=near.valence[1], texture=near.texture[0], energy=near.energy[0])

    assert draw_recipes(mood, "", [], [genre])[0].genre is genre


def test_a_wish_sees_all_recipes_that_were_not_used() -> None:
    [used, *_] = draw_recipes(CAFE, "", [], [])
    drawn = draw_recipes(CAFE, "ud", remember([used]), [])

    assert {recipe.name for recipe in drawn} == {one.name for one in RECIPES} - {used.name}


@pytest.mark.parametrize("recipe", RECIPES, ids=lambda recipe: recipe.name)
def test_the_tempo_follows_the_energy_inside_the_recipe(recipe: Recipe) -> None:
    slowest, fastest = recipe.tempo

    calm = [choose_tempo(recipe, -1) for _ in range(20)]
    lively = [choose_tempo(recipe, 1) for _ in range(20)]

    assert slowest <= min(calm) <= max(calm) <= slowest + 3
    assert fastest - 3 <= min(lively) <= max(lively) <= fastest


@pytest.mark.parametrize("recipe", RECIPES, ids=lambda recipe: recipe.name)
def test_a_happy_mood_is_bright_and_a_sad_mood_is_dark(recipe: Recipe) -> None:
    assert {choose_harmony(recipe, 1) for _ in range(20)} <= set(recipe.bright)
    assert {choose_harmony(recipe, -1) for _ in range(20)} <= set(recipe.dark)
