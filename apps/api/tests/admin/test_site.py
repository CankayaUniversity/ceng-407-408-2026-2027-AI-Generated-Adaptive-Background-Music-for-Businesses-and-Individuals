from typing import Any

import pytest
import sqlalchemy as sa
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.admin.models import SiteSettings
from app.admin.schemas import ChangedBudget, SiteChoices
from app.admin.service import (
    find_monthly_budget,
    find_site_choices,
    save_budget,
    write_site_settings,
)
from app.core.database import engine

pytestmark = pytest.mark.usefixtures("empty_database")

FIRST_CHOICES = {
    "sign_up_is_open": False,
    "web_address": "http://localhost:3000",
    "songs_each_day": 10,
    "operator": "",
    "contact_email": None,
}

OTHER_CHOICES = {
    "sign_up_is_open": True,
    "web_address": "https://music.example.com",
    "songs_each_day": 3,
    "operator": "A small student team",
    "contact_email": "team@example.com",
}


def read_choices() -> dict[str, Any]:
    with Session(engine) as session:
        return find_site_choices(session).model_dump()


def write_choices(**changes: object) -> None:
    choices = SiteChoices.model_validate(OTHER_CHOICES | changes)

    with Session(engine) as session, session.begin():
        write_site_settings(session, choices)


def write_budget(dollars: str) -> None:
    with Session(engine) as session:
        save_budget(session, ChangedBudget.model_validate({"monthly_budget": dollars}))


def test_a_new_site_has_the_first_choices() -> None:
    assert read_choices() == FIRST_CHOICES


def test_a_budget_leaves_the_choices_as_they_are() -> None:
    write_budget("5")
    assert read_choices() == FIRST_CHOICES

    write_choices()
    write_budget("7")
    assert read_choices() == OTHER_CHOICES


def test_the_choices_leave_the_budget_as_it_is() -> None:
    write_budget("5")
    write_choices()

    with Session(engine) as session:
        assert find_monthly_budget(session) == 5


@pytest.mark.parametrize(
    ("entered", "saved"),
    [
        ("https://music.example.com/", "https://music.example.com"),
        ("HTTPS://Music.Example.com", "https://music.example.com"),
        ("http://192.168.1.20:3001", "http://192.168.1.20:3001"),
    ],
)
def test_a_web_address_has_no_slash_at_its_end(entered: str, saved: str) -> None:
    write_choices(web_address=entered)

    assert read_choices()["web_address"] == saved


@pytest.mark.parametrize(
    "changes",
    [
        {"web_address": ""},
        {"web_address": "music.example.com"},
        {"web_address": "http://music.example.com"},
        {"web_address": "https://music.example.com/home"},
        {"web_address": "https://music.example.com?from=mail"},
        {"web_address": "https://name:word@music.example.com"},
        {"songs_each_day": -1},
        {"songs_each_day": 101},
        {"operator": "a" * 201},
        {"contact_email": "nobody"},
        {"monthly_budget": 5},
    ],
)
def test_a_wrong_choice_is_refused(changes: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        write_choices(**changes)


@pytest.mark.parametrize("songs_each_day", [-1, 101])
def test_the_database_refuses_a_wrong_number_of_songs(songs_each_day: int) -> None:
    write_choices()

    with pytest.raises(IntegrityError), engine.begin() as connection:
        connection.execute(sa.update(SiteSettings).values(songs_each_day=songs_each_day))
