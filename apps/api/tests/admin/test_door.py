import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError

from app.admin.models import AdminDoor
from app.core.database import engine
from app.users.models import User
from tests.samples import sign_in, visit


def read_door_of(user: User) -> str | None:
    door: str | None = sign_in(user).get("/api/users/me").json()["admin_door"]

    return door


def test_only_moderators_and_admins_know_the_door(user: User, moderator: User, admin: User) -> None:
    door = read_door_of(admin)

    assert door is not None
    assert len(door) == 16

    assert read_door_of(moderator) == door
    assert read_door_of(user) is None


def test_an_admin_replaces_the_door_and_the_old_one_is_gone(admin: User, moderator: User) -> None:
    old = read_door_of(admin)
    client = sign_in(admin)

    response = client.post("/api/admin/door")

    assert response.status_code == 200
    assert response.json()["word"] != old
    assert response.json()["word"] == read_door_of(admin) == read_door_of(moderator)

    [entry] = client.get("/api/admin/audit").json()["items"]

    assert (entry["action"], entry["target"]) == ("change_door", "door")


def test_nobody_else_replaces_the_door(user: User, moderator: User, admin: User) -> None:
    door = read_door_of(admin)

    assert visit().post("/api/admin/door").status_code == 401
    assert sign_in(user).post("/api/admin/door").status_code == 403
    assert sign_in(moderator).post("/api/admin/door").status_code == 403

    assert read_door_of(admin) == door


@pytest.mark.parametrize("word", ["", "admin", "Admin00000000000", "admin/0000000000"])
def test_the_database_refuses_a_door_that_is_easy_or_no_address(word: str) -> None:
    with pytest.raises(IntegrityError), engine.begin() as connection:
        connection.execute(sa.update(AdminDoor).values(word=word))
