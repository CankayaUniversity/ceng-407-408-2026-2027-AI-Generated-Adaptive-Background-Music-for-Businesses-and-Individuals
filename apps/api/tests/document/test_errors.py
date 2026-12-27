from collections.abc import Callable

import pytest

from app.admin.connection import ProviderRefused, ProviderUnreachable
from app.auth.access import AccessWithRole, Blocked, NotAllowed, NotSignedIn, SignedInAccess
from app.core.errors import AppError, NotFound, WrongInput
from app.core.limits import TooManyAttempts
from app.document.errors import find_errors
from app.reports.decisions import AlreadyDecided, NothingToHide, NothingToShow, decide
from app.songs import service
from app.songs.cards import find_visible_song


def raise_inside() -> None:
    def refuse() -> None:
        raise WrongInput

    refuse()


def use_a_module(session: object) -> object:
    del session

    return service.lock_own_song


def catch_nothing(not_found: object) -> object:
    return not_found


@pytest.mark.parametrize(
    ("start", "errors"),
    [
        (find_visible_song, {NotFound}),
        (decide, {NotFound, NotAllowed, AlreadyDecided, NothingToHide, NothingToShow}),
        (SignedInAccess, {NotSignedIn, Blocked}),
        (AccessWithRole, {NotSignedIn, Blocked, NotAllowed}),
        (print, set()),
    ],
)
def test_the_errors_come_from_the_code(
    start: Callable[..., object], errors: set[type[AppError]]
) -> None:
    assert find_errors([start]) == errors


def test_only_code_of_the_app_is_followed() -> None:
    assert find_errors([raise_inside, use_a_module, catch_nothing]) == set()


def test_functions_inside_and_functions_of_a_module_are_followed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    for function in (raise_inside, use_a_module, catch_nothing):
        monkeypatch.setattr(function, "__module__", "app.example")

    assert find_errors([raise_inside]) == {WrongInput}
    assert find_errors([use_a_module]) == {NotFound}
    assert find_errors([catch_nothing]) == set()


def test_every_error_of_a_connection_test_is_found() -> None:
    errors = find_errors([ProviderRefused, ProviderUnreachable, TooManyAttempts])

    assert errors == {ProviderRefused, ProviderUnreachable, TooManyAttempts}
