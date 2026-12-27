from collections.abc import Callable, Iterator

import pytest
from httpx2 import Response

from app.admin.connection import Connections, find_connections
from app.clients.language_model.service import LanguageModelRefused, LanguageModelUnavailable
from app.clients.music.service import (
    MusicAccount,
    MusicError,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
)
from app.main import app
from app.users.models import User
from tests.admin.samples import (
    Answer,
    SampleLanguageModel,
    SampleMusicAccountReader,
    SamplePhotoReader,
    answer_with,
    find_actions,
)
from tests.samples import sign_in

type Connect = Callable[[Connections], None]


@pytest.fixture
def connect() -> Iterator[Connect]:
    def replace(connections: Connections) -> None:
        app.dependency_overrides[find_connections] = lambda: connections

    yield replace

    app.dependency_overrides.clear()


def check(admin: User, kind: str) -> Response:
    return sign_in(admin).post(f"/api/admin/providers/{kind}/test")


@pytest.mark.parametrize(
    ("answer", "works", "shown"),
    [
        (answer_with("42"), True, "42"),
        (answer_with("The result is 42."), True, "The result is 42."),
        (answer_with("41"), False, "41"),
        ("no json", False, "no json"),
        ("x" * 1000, False, "x" * 200),
        ("", False, ""),
    ],
)
def test_the_text_model_does_a_small_calculation(
    admin: User, connect: Connect, answer: str, works: bool, shown: str
) -> None:
    connect(Connections(text=lambda _: SampleLanguageModel(answer)))

    response = check(admin, "text")

    assert response.status_code == 200
    assert response.json() == {
        "works": works,
        "seconds": response.json()["seconds"],
        "answer": shown,
    }
    assert 0 <= response.json()["seconds"] < 5
    assert find_actions() == [(admin.username, "test_provider", "text")]


def test_the_photo_model_names_the_colour_of_a_picture(admin: User, connect: Connect) -> None:
    connect(Connections(photo=lambda _: SamplePhotoReader(answer_with)))

    for _ in range(5):
        assert check(admin, "photo").json()["works"] is True

    connect(Connections(photo=lambda _: SamplePhotoReader(lambda _: answer_with("a cat"))))

    assert check(admin, "photo").json()["works"] is False


@pytest.mark.parametrize("can_make_songs", [True, False])
def test_the_music_service_shows_its_plan(
    admin: User, connect: Connect, can_make_songs: bool
) -> None:
    account = MusicAccount(plan="pro, active", can_make_songs=can_make_songs)
    connect(Connections(music=lambda _: SampleMusicAccountReader(account)))

    answer = check(admin, "music").json()

    assert (answer["works"], answer["answer"]) == (can_make_songs, "pro, active")


@pytest.mark.parametrize(
    ("failure", "code"),
    [
        (LanguageModelRefused(), "provider_refused"),
        (LanguageModelUnavailable(), "provider_unreachable"),
    ],
)
def test_a_model_that_does_not_answer_says_what_to_check(
    admin: User, connect: Connect, failure: Answer, code: str
) -> None:
    connect(Connections(text=lambda _: SampleLanguageModel(failure)))

    response = check(admin, "text")

    assert (response.status_code, response.json()["code"]) == (502, code)
    assert find_actions() == [(admin.username, "test_provider", "text")]


@pytest.mark.parametrize(
    ("failure", "code"),
    [
        (ServiceRefused(401), "provider_refused"),
        (ServiceBusy(), "provider_unreachable"),
        (ServiceUnreachable(), "provider_unreachable"),
        (ResultUnknown(), "provider_unreachable"),
    ],
)
def test_a_music_service_that_does_not_answer_says_what_to_check(
    admin: User, connect: Connect, failure: MusicError, code: str
) -> None:
    connect(Connections(music=lambda _: SampleMusicAccountReader(failure)))

    response = check(admin, "music")

    assert (response.status_code, response.json()["code"]) == (502, code)


@pytest.mark.parametrize("kind", ["photo", "text", "music"])
def test_a_provider_that_is_not_saved_cannot_be_tested(admin: User, kind: str) -> None:
    assert check(admin, kind).json()["code"] == "not_available"
    assert find_actions() == []


def test_another_kind_is_wrong_input(admin: User) -> None:
    assert check(admin, "covers").status_code == 422
