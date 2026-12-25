from collections.abc import Iterator

import pytest

from app.main import app
from app.users.models import User
from tests.samples import change_user


@pytest.fixture(autouse=True)
def no_sample_model_stays() -> Iterator[None]:
    yield

    app.dependency_overrides.clear()


@pytest.fixture
def photographer(user: User) -> User:
    change_user(user, allows_photos=True)

    return user
