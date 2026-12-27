from collections import Counter
from pathlib import Path
from string import Template
from typing import Annotated

from pydantic import Field

from app.clients.language_model.service import (
    LanguageModel,
    Question,
    WrongAnswer,
    ask_for_answer,
)
from app.core.schemas import Input
from app.songs.planning import UnreadableSongPlan
from app.songs.recipes import RECIPES, Recipe
from app.songs.schemas import RecipeName, Room

FEWEST_FITTING_RECIPES = 6
MOST_FITTING_RECIPES = 12

INSTRUCTIONS = Template((Path(__file__).parent / "fitting_prompt.txt").read_text(encoding="utf-8"))
NAMES = {recipe.name for recipe in RECIPES}


class RoomQuestion(Room):
    last_problem: str | None = None


class FittingRecipes(Input):
    recipes: Annotated[
        list[RecipeName],
        Field(min_length=FEWEST_FITTING_RECIPES, max_length=MOST_FITTING_RECIPES),
    ]


def describe_recipe(recipe: Recipe) -> str:
    slowest, fastest = recipe.tempo

    return f"- {recipe.name}: {recipe.genre.replace('_', ' ')}, {slowest} to {fastest} BPM"


def write_question() -> Question:
    instructions = INSTRUCTIONS.substitute(
        fewest=FEWEST_FITTING_RECIPES,
        most=MOST_FITTING_RECIPES,
        styles="\n".join(map(describe_recipe, RECIPES)),
    )

    return Question(instructions, FittingRecipes.model_json_schema())


def write_data(room: Room, problem: str | None) -> str:
    question = RoomQuestion(**room.model_dump(), last_problem=problem)

    return question.model_dump_json(exclude_none=True)


def read_answer(text: str) -> list[str]:
    names = FittingRecipes.model_validate_json(text).recipes
    unknown = [name for name in names if name not in NAMES]
    repeated = [name for name, times in Counter(names).items() if times > 1]

    if unknown:
        problem = f"these names are not in the list: {', '.join(unknown)}"

        raise WrongAnswer(problem)

    if repeated:
        problem = f"these names are there two times: {', '.join(repeated)}"

        raise WrongAnswer(problem)

    return names


def is_known(room: Room) -> bool:
    return any((room.place, room.summary, room.tags))


def find_fitting_recipes(language_model: LanguageModel, room: Room) -> list[str]:
    if not is_known(room):
        return []

    question = write_question()

    return ask_for_answer(
        lambda problem: language_model.ask_about_text(question, write_data(room, problem)),
        read_answer,
        UnreadableSongPlan,
    )
