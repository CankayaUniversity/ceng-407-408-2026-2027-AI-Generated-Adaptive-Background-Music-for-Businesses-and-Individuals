import re
from collections.abc import Sequence
from itertools import product

import pytest

from app.moods.schemas import Scores
from app.plans.schemas import SONGS_OF_A_PLAN
from app.songs.arrangement import write_music_prompt
from app.songs.checks import VOICE
from app.songs.recipes import (
    RECIPES,
    LeadDealer,
    Recipe,
    RecipeHints,
    choose_harmony,
    choose_tempo,
    draw_recipes,
    measure_distance,
)
from app.songs.schemas import RECENT_SONGS, Arrangement, DrawnRecipe, Genre, RecentSong
from app.users.styles import ARTISTS
from tests.songs.samples import follow_recipe

CAFE = Scores(valence=0.4, texture=-0.6, energy=-0.3)
CLUB = Scores(valence=0.7, texture=0.8, energy=0.9)

ROOMS = {
    "cafe": CAFE,
    "club": CLUB,
    "bar": Scores(valence=0.5, texture=0.7, energy=0.8),
    "gym": Scores(valence=0.6, texture=0.6, energy=0.95),
    "office": Scores(valence=-0.1, texture=0.2, energy=-0.3),
    "rainy home": Scores(valence=-0.7, texture=-0.5, energy=-0.6),
    "spa": Scores(valence=0.3, texture=-0.2, energy=-0.95),
}

CORNERS = [
    Scores(valence=valence, texture=texture, energy=energy)
    for valence, texture, energy in product((-1, 0, 1), repeat=3)
]

RECIPE_OF_NAME = {recipe.name: recipe for recipe in RECIPES}

each_recipe = pytest.mark.parametrize("recipe", RECIPES, ids=lambda recipe: recipe.name)
each_room = pytest.mark.parametrize("mood", ROOMS.values(), ids=ROOMS)


KEBAB_RESTAURANT = Scores(valence=0.6, texture=0, energy=0.4)

FITTING = [
    "southeastern Anatolian evening circle",
    "slow bağlama folk melody",
    "modern acoustic Anatolian trio",
    "Thracian clarinet dance",
    "1970s Anatolian psychedelic groove",
    "nostalgic Turkish string pop",
    "Turkish summer pop",
    "Mediterranean guitar duo",
    "Aegean zeybek",
    "Balkan village waltz",
]

NO_HINTS = RecipeHints(recent_songs=[], fitting_recipes=[])


def draw_plan(
    mood: Scores,
    recent_songs: Sequence[RecentSong] = (),
    favourites: Sequence[Genre] = (),
    fitting: Sequence[str] = (),
) -> list[DrawnRecipe]:
    hints = RecipeHints(recent_songs, fitting)
    hands = draw_recipes(mood, "", favourites, hints, SONGS_OF_A_PLAN)

    return [recipe for [recipe] in hands]


def remember(drawn: list[DrawnRecipe]) -> list[RecentSong]:
    return [
        RecentSong(title=recipe.name, genre=recipe.genre, recipe=recipe.name, lead=recipe.leads[0])
        for recipe in drawn
    ]


def draw_plans(mood: Scores, count: int, fitting: Sequence[str] = ()) -> list[list[DrawnRecipe]]:
    plans: list[list[DrawnRecipe]] = []
    recent_songs: list[RecentSong] = []

    for _ in range(count):
        plan = draw_plan(mood, recent_songs, fitting=fitting)

        plans.append(plan)
        recent_songs = [*remember(plan), *recent_songs][:RECENT_SONGS]

    return plans


def test_each_genre_has_several_recipes_with_their_own_names() -> None:
    assert len(RECIPE_OF_NAME) == len(RECIPES)
    assert all(sum(one.genre is genre for one in RECIPES) >= 4 for genre in Genre)


def test_no_recipe_has_the_name_of_an_artist() -> None:
    words = " ".join(recipe.model_dump_json() for recipe in RECIPES).lower()

    assert [one.name for one in ARTISTS.values() if one.name.lower() in words] == []


@each_recipe
def test_no_recipe_needs_or_forbids_a_voice(recipe: Recipe) -> None:
    names = [*recipe.leads, *recipe.core, *recipe.support, *recipe.avoid]

    assert [name for name in names if VOICE.search(name)] == []


@each_recipe
def test_each_recipe_can_become_a_song(recipe: Recipe) -> None:
    for lead in recipe.leads:
        drawn = DrawnRecipe(
            name=recipe.name,
            genre=recipe.genre,
            tempo=recipe.tempo[0],
            rhythm=recipe.rhythm,
            harmony=recipe.bright[0],
            leads=[lead],
            core=recipe.core,
            support=recipe.support,
            sound=recipe.sound,
            avoid=recipe.avoid,
        )

        idea = follow_recipe(drawn.model_dump(mode="json"), sections=3)
        prompt = write_music_prompt(Arrangement.model_validate(idea["arrangement"]))

        assert all(name in prompt for name in (lead, *recipe.core))


@pytest.mark.parametrize("mood", CORNERS)
def test_each_mood_gets_five_recipes_with_five_lead_instruments(mood: Scores) -> None:
    drawn = draw_plan(mood)

    assert [len(recipe.leads) for recipe in drawn] == [1] * SONGS_OF_A_PLAN
    assert len({recipe.name for recipe in drawn}) == SONGS_OF_A_PLAN
    assert len({recipe.leads[0] for recipe in drawn}) == SONGS_OF_A_PLAN


@each_room
def test_the_recipes_fit_the_room_also_in_the_fourth_plan(mood: Scores) -> None:
    drawn = [recipe for plan in draw_plans(mood, 4) for recipe in plan]

    assert max(measure_distance(RECIPE_OF_NAME[one.name], mood) for one in drawn) < 0.65


@each_room
def test_the_next_plan_has_other_recipes_and_other_lead_instruments(mood: Scores) -> None:
    first, second = draw_plans(mood, 2)

    assert {one.name for one in first}.isdisjoint(one.name for one in second)
    assert {one.leads[0] for one in first}.isdisjoint(one.leads[0] for one in second)


@each_room
def test_four_plans_in_a_row_visit_many_genres(mood: Scores) -> None:
    genres = {recipe.genre for plan in draw_plans(mood, 4) for recipe in plan}

    assert len(genres) >= 7


@pytest.mark.parametrize("mood", CORNERS)
@pytest.mark.parametrize("favourites", [[], [Genre.ROCK, Genre.HOUSE]])
def test_a_known_place_gets_only_recipes_that_fit_it(mood: Scores, favourites: list[Genre]) -> None:
    recent_songs = remember([recipe for plan in draw_plans(mood, 4, FITTING) for recipe in plan])
    drawn = draw_plan(mood, recent_songs, favourites, FITTING)

    assert {recipe.name for recipe in drawn} <= set(FITTING)


def test_the_first_plan_of_a_place_has_its_best_recipe_and_several_genres() -> None:
    drawn = draw_plan(KEBAB_RESTAURANT, fitting=FITTING)

    assert drawn[0].name == FITTING[0]
    assert {recipe.name for recipe in drawn} <= set(FITTING[:8])
    assert 2 <= sum(recipe.genre is Genre.ANATOLIAN for recipe in drawn) <= 4


def test_the_second_plan_of_a_place_has_other_recipes_that_fit_it() -> None:
    first, second = draw_plans(KEBAB_RESTAURANT, 2, FITTING)

    assert {one.name for one in first} | {one.name for one in second} == set(FITTING)


def test_each_song_with_a_wish_starts_from_its_own_recipe_of_the_place() -> None:
    fitting = [name for name in FITTING if RECIPE_OF_NAME[name].genre is Genre.ANATOLIAN]
    hints = RecipeHints(recent_songs=[], fitting_recipes=fitting)
    hands = draw_recipes(KEBAB_RESTAURANT, "ud", [], hints, SONGS_OF_A_PLAN)
    firsts = {hand[0].name for hand in hands}

    assert len(firsts) == SONGS_OF_A_PLAN
    assert firsts <= set(fitting)
    assert [len({recipe.genre for recipe in hand}) for hand in hands] == [len(Genre)] * 5


def test_a_genre_with_many_recent_songs_waits() -> None:
    jazz = RecentSong(title="Old", genre=Genre.JAZZ, recipe=None, lead=None)

    assert Genre.JAZZ in {one.genre for _ in range(60) for one in draw_plan(CAFE)}
    assert Genre.JAZZ not in {
        one.genre for _ in range(60) for one in draw_plan(CAFE, [jazz] * RECENT_SONGS)
    }


@pytest.mark.parametrize("genre", Genre)
def test_a_favourite_genre_comes_first_when_it_is_near(genre: Genre) -> None:
    near = next(recipe for recipe in RECIPES if recipe.genre is genre)
    mood = Scores(valence=near.valence[1], texture=near.texture[0], energy=near.energy[0])

    assert draw_plan(mood, favourites=[genre])[0].genre is genre


@pytest.mark.parametrize("valence", [-1, 1])
@pytest.mark.parametrize("energy", [-1, 1])
def test_the_mood_sets_the_harmony_and_the_tempo_of_a_drawn_recipe(
    valence: float, energy: float
) -> None:
    for drawn in draw_plan(Scores(valence=valence, texture=0, energy=energy)):
        recipe = RECIPE_OF_NAME[drawn.name]
        lowest, highest = recipe.energy
        slowest, fastest = recipe.tempo

        assert drawn.harmony in (recipe.bright if valence == 1 else recipe.dark)

        if energy >= highest:
            assert drawn.tempo >= fastest - 3

        if energy <= lowest:
            assert drawn.tempo <= slowest + 3


@pytest.mark.parametrize("wish", ["", "ud"])
def test_five_songs_for_an_unknown_place_have_five_genres_also_with_a_favourite(
    wish: str,
) -> None:
    mood = Scores(valence=0.5, texture=-0.5, energy=-0.3)
    hands = draw_recipes(mood, wish, [Genre.ANATOLIAN], NO_HINTS, SONGS_OF_A_PLAN)

    assert len({hand[0].genre for hand in hands}) == SONGS_OF_A_PLAN


def test_a_wish_gives_each_song_all_genres_and_another_first_genre() -> None:
    hands = draw_recipes(CAFE, "ud", [], NO_HINTS, SONGS_OF_A_PLAN)

    assert [len({recipe.genre for recipe in hand}) for hand in hands] == [len(Genre)] * 5
    assert [len(hand) for hand in hands] == [len(Genre)] * 5
    assert len({hand[0].genre for hand in hands}) == SONGS_OF_A_PLAN


@each_room
def test_the_first_recipe_with_a_wish_fits_the_room(mood: Scores) -> None:
    hands = draw_recipes(mood, "ud", [], NO_HINTS, SONGS_OF_A_PLAN)

    assert max(measure_distance(RECIPE_OF_NAME[hand[0].name], mood) for hand in hands) < 0.3


@each_recipe
def test_a_player_in_the_rhythm_does_not_only_lead(recipe: Recipe) -> None:
    others = " ".join((*recipe.core, *recipe.support))
    in_rhythm = [lead for lead in recipe.leads if re.search(rf"\b{lead}\b", recipe.rhythm)]

    assert [lead for lead in in_rhythm if lead not in others] == []


@pytest.mark.parametrize("genre", Genre)
def test_a_wish_for_one_genre_gives_different_recipes_of_it(genre: Genre) -> None:
    recipes = sum(recipe.genre is genre for recipe in RECIPES)
    hands = draw_recipes(CAFE, "one genre", [], NO_HINTS, SONGS_OF_A_PLAN)
    names = {recipe.name for hand in hands for recipe in hand if recipe.genre is genre}

    assert len(names) == min(recipes, SONGS_OF_A_PLAN)


def test_a_wish_sees_all_lead_instruments() -> None:
    [hand] = draw_recipes(CAFE, "ud", [], NO_HINTS, 1)

    assert all(sorted(one.leads) == sorted(RECIPE_OF_NAME[one.name].leads) for one in hand)


def test_a_recent_lead_instrument_comes_last_and_a_dealt_one_after_it() -> None:
    recent = RecentSong(title="Old", genre=None, recipe=None, lead="oud")
    dealer = LeadDealer([recent])

    first = dealer.deal(["oud", "ney", "cura"])
    second = dealer.deal(["oud", "ney", "cura"])

    assert (first[2], set(first)) == ("oud", {"oud", "ney", "cura"})
    assert second == [first[1], "oud", first[0]]


@each_recipe
def test_the_tempo_follows_the_energy_inside_the_recipe(recipe: Recipe) -> None:
    slowest, fastest = recipe.tempo

    calm = [choose_tempo(recipe, -1) for _ in range(20)]
    lively = [choose_tempo(recipe, 1) for _ in range(20)]

    assert slowest <= min(calm) <= max(calm) <= slowest + 3
    assert fastest - 3 <= min(lively) <= max(lively) <= fastest


@each_recipe
def test_a_happy_mood_is_bright_and_a_sad_mood_is_dark(recipe: Recipe) -> None:
    assert {choose_harmony(recipe, 1) for _ in range(20)} <= set(recipe.bright)
    assert {choose_harmony(recipe, -1) for _ in range(20)} <= set(recipe.dark)
