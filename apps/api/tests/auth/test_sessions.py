from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient

from app.auth.models import LoginSession
from app.core.database import engine
from app.users.models import User
from tests.samples import sign_in

PATH = "/api/auth/devices"


def list_devices(client: TestClient) -> list[dict[str, Any]]:
    devices: list[dict[str, Any]] = client.get(PATH).json()

    return devices


def is_signed_in(client: TestClient) -> bool:
    return client.get("/api/users/me").status_code == 200


def test_a_person_sees_only_the_own_devices(user: User, other_user: User) -> None:
    first, second = sign_in(user), sign_in(user)
    sign_in(other_user)

    devices = list_devices(first)

    assert [device["is_this_one"] for device in devices] == [False, True]
    assert [device["is_this_one"] for device in list_devices(second)] == [True, False]
    assert set(devices[0]) == {"id", "browser", "system", "last_used_at", "is_this_one"}


def test_a_device_whose_time_ended_is_not_in_the_list(user: User) -> None:
    this_device = sign_in(user)
    [device] = list_devices(this_device)
    sign_in(user)

    with engine.begin() as connection:
        connection.execute(
            sa.update(LoginSession)
            .where(LoginSession.public_id != device["id"])
            .values(ends_at=datetime.now(UTC))
        )

    assert [found["id"] for found in list_devices(this_device)] == [device["id"]]


def test_a_person_signs_out_one_device(user: User) -> None:
    this_device, other_device, third_device = (sign_in(user) for _ in range(3))
    [other_id] = [found["id"] for found in list_devices(other_device) if found["is_this_one"]]

    assert this_device.delete(f"{PATH}/{other_id}").status_code == 204

    assert not is_signed_in(other_device)
    assert is_signed_in(this_device)
    assert is_signed_in(third_device)
    assert this_device.delete(f"{PATH}/{other_id}").status_code == 404


def test_a_person_signs_out_all_other_devices(user: User, other_user: User) -> None:
    this_device, other_device = sign_in(user), sign_in(user)
    device_of_another_person = sign_in(other_user)

    assert this_device.delete(PATH).status_code == 204

    assert is_signed_in(this_device)
    assert not is_signed_in(other_device)
    assert is_signed_in(device_of_another_person)


def test_nobody_signs_out_the_device_of_another_person(user: User, other_user: User) -> None:
    device = sign_in(other_user)
    [found] = list_devices(device)

    refused = sign_in(user).delete(f"{PATH}/{found['id']}")

    assert refused.status_code == 404
    assert refused.json() == sign_in(user).delete(f"{PATH}/{uuid4()}").json()
    assert is_signed_in(device)


@pytest.mark.parametrize(
    ("method", "path"), [("GET", PATH), ("DELETE", PATH), ("DELETE", f"{PATH}/{uuid4()}")]
)
def test_a_visitor_has_no_devices(client: TestClient, method: str, path: str) -> None:
    assert client.request(method, path).status_code == 401
