import json

import pytest

from app.songs.fitting import FEWEST_FITTING_RECIPES, find_fitting_recipes, write_question
from app.songs.planning import UnreadableSongPlan
from app.songs.recipes import RECIPES
from app.songs.schemas import Room
from tests.songs.samples import FITTING_RECIPES, SampleLanguageModel, write_fitting

KEBAB_RESTAURANT = {
    "place": "Kebab restaurant",
    "summary": "A full kebab restaurant with painted plates.",
    "tags": ["family table"],
    "valence": 0.5,
    "texture": -0.6,
    "energy": 0.1,
    "favourite_styles": ["jazz"],
}

UNKNOWN = {"place": None, "summary": None, "tags": None}


def ask(language_model: SampleLanguageModel, **changes: object) -> list[str]:
    return find_fitting_recipes(language_model, Room.model_validate(KEBAB_RESTAURANT | changes))


def answer_in_order(*answers: str) -> SampleLanguageModel:
    language_model = SampleLanguageModel()
    language_model.fitting = [*answers]

    return language_model


def test_the_model_chooses_the_recipes_of_a_place_in_its_own_order() -> None:
    chosen = FITTING_RECIPES[::-1]
    language_model = answer_in_order(write_fitting(chosen))

    assert ask(language_model) == chosen
    assert [json.loads(room) for room in language_model.rooms] == [KEBAB_RESTAURANT]


def test_the_instructions_have_the_name_of_each_recipe() -> None:
    lines = write_question().instructions.splitlines()

    assert [
        recipe.name
        for recipe in RECIPES
        if not any(line.startswith(f"- {recipe.name}: ") for line in lines)
    ] == []


@pytest.mark.parametrize("known", ["place", "summary", "tags"])
def test_one_known_thing_about_a_place_is_enough(known: str) -> None:
    assert ask(SampleLanguageModel(), **(UNKNOWN | {known: KEBAB_RESTAURANT[known]}))


def test_nobody_is_asked_about_an_unknown_place() -> None:
    language_model = SampleLanguageModel()

    assert ask(language_model, **UNKNOWN) == []
    assert language_model.rooms == []


@pytest.mark.parametrize(
    ("wrong", "problem"),
    [
        ([*FITTING_RECIPES, "kebab metal"], "these names are not in the list: kebab metal"),
        (
            [*FITTING_RECIPES, FITTING_RECIPES[0]],
            f"these names are there two times: {FITTING_RECIPES[0]}",
        ),
    ],
)
def test_a_wrong_choice_is_asked_again_with_its_problem(wrong: list[str], problem: str) -> None:
    language_model = answer_in_order(write_fitting(wrong), write_fitting())

    assert ask(language_model) == FITTING_RECIPES
    assert json.loads(language_model.rooms[1]) == KEBAB_RESTAURANT | {"last_problem": problem}


def test_two_wrong_choices_end_the_work() -> None:
    too_few = write_fitting(FITTING_RECIPES[: FEWEST_FITTING_RECIPES - 1])

    with pytest.raises(UnreadableSongPlan):
        ask(answer_in_order(too_few, "not json"))
