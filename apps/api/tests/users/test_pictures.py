from collections.abc import Callable
from io import BytesIO

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from PIL import Image
from sqlalchemy.orm import Session

from app.clients.models import UnusedFile
from app.clients.storage import FileType, StorageUnavailable, read_file, save_file
from app.core.database import engine
from app.core.photo import MAX_PHOTO_BYTES
from app.users.models import User
from tests.samples import change_user, sign_in, visit

PATH = "/api/users/me/picture"

pytestmark = pytest.mark.usefixtures("empty_queue")


def make_photo(size: tuple[int, int] = (900, 600), color: str = "red") -> bytes:
    photo = BytesIO()
    exif = Image.Exif()
    exif[0x010F] = "Camera of a person"
    Image.new("RGB", size, color).save(photo, format="JPEG", exif=exif)

    return photo.getvalue()


def save_picture(client: TestClient, photo: bytes) -> Response:
    return client.put(PATH, content=photo)


def find_file(user: User) -> str | None:
    with Session(engine) as session:
        return session.get_one(User, user.id).picture_file


@pytest.mark.parametrize("size", [(900, 600), (600, 900), (40, 40)])
def test_a_picture_becomes_a_square_without_metadata(user: User, size: tuple[int, int]) -> None:
    saved = save_picture(sign_in(user), make_photo(size))

    assert saved.status_code == 200

    answer = visit().get(saved.json()["picture"])

    assert answer.status_code == 200
    assert answer.headers["Content-Type"] == "image/webp"

    with Image.open(BytesIO(answer.content)) as picture:
        assert (picture.format, picture.size) == ("WEBP", (512, 512))
        assert not picture.getexif()


def test_a_new_picture_replaces_the_old_file(
    user: User, run_waiting_tasks: Callable[[], None]
) -> None:
    client = sign_in(user)

    first = save_picture(client, make_photo()).json()["picture"]
    first_file = find_file(user)
    second = save_picture(client, make_photo(color="blue")).json()["picture"]
    second_file = find_file(user)

    run_waiting_tasks()

    assert first != second
    assert first_file is not None
    assert second_file is not None
    assert read_file(first_file) is None
    assert read_file(second_file) is not None


def test_a_person_deletes_the_picture(user: User, run_waiting_tasks: Callable[[], None]) -> None:
    client = sign_in(user)
    address = save_picture(client, make_photo()).json()["picture"]
    file_name = find_file(user)

    deleted = client.delete(PATH)
    run_waiting_tasks()

    assert deleted.json()["picture"] is None
    assert visit().get(address).status_code == 404
    assert file_name is not None
    assert read_file(file_name) is None
    assert client.delete(PATH).status_code == 200


def test_a_person_without_a_picture_and_an_unknown_person_look_the_same(user: User) -> None:
    without = visit().get(f"/api/users/{user.username}/picture")
    unknown = visit().get("/api/users/nobody/picture")

    assert without.status_code == unknown.status_code == 404
    assert without.json() == unknown.json()


def test_nobody_sees_the_picture_of_a_blocked_person(user: User) -> None:
    address = save_picture(sign_in(user), make_photo()).json()["picture"]

    change_user(user, block_reason="Spam")

    assert visit().get(address).status_code == 404


@pytest.mark.parametrize(
    ("photo", "status", "code"),
    [
        (b"", 422, "unreadable_photo"),
        (b"not a photo", 422, "unreadable_photo"),
        (bytes(MAX_PHOTO_BYTES + 1), 413, "too_large"),
    ],
    ids=["nothing", "no photo", "large file"],
)
def test_a_wrong_file_changes_nothing(user: User, photo: bytes, status: int, code: str) -> None:
    client = sign_in(user)
    save_picture(client, make_photo())
    before = find_file(user)

    refused = save_picture(client, photo)

    assert (refused.status_code, refused.json()["code"]) == (status, code)
    assert find_file(user) == before


def test_a_picture_that_is_not_stored_changes_nothing(
    user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    client = sign_in(user)
    save_picture(client, make_photo())
    before = find_file(user)

    def fail(*_: object) -> None:
        raise StorageUnavailable

    monkeypatch.setattr("app.users.pictures.save_file", fail)

    with pytest.raises(StorageUnavailable):
        save_picture(client, make_photo())

    assert find_file(user) == before
    assert before is not None
    assert read_file(before) is not None


@pytest.fixture
def do_during_the_upload(monkeypatch: pytest.MonkeyPatch) -> Callable[[Callable[[], None]], None]:
    def do(step: Callable[[], None]) -> None:
        def upload(name: str, content: bytes, file_type: FileType) -> None:
            save_file(name, content, file_type)
            step()

        monkeypatch.setattr("app.users.pictures.save_file", upload)

    return do


def test_an_upload_needs_no_connection_and_locks_nobody(
    user: User, do_during_the_upload: Callable[[Callable[[], None]], None]
) -> None:
    client = sign_in(user)
    pool = engine.pool
    open_connections: list[int] = []

    assert isinstance(pool, sa.QueuePool)

    do_during_the_upload(lambda: open_connections.append(pool.checkedout()))

    assert save_picture(client, make_photo()).status_code == 200
    assert open_connections == [0]


def test_a_picture_goes_away_when_the_person_leaves_during_the_upload(
    user: User,
    do_during_the_upload: Callable[[Callable[[], None]], None],
    run_waiting_tasks: Callable[[], None],
) -> None:
    client = sign_in(user)

    def leave() -> None:
        with Session(engine) as session, session.begin():
            session.execute(sa.text("SET LOCAL lock_timeout = '3s'"))
            session.execute(sa.delete(User).where(User.id == user.id))

    do_during_the_upload(leave)

    assert save_picture(client, make_photo()).status_code == 404

    with Session(engine) as session:
        [unused_name] = session.scalars(sa.select(UnusedFile.name))

    assert read_file(unused_name) is not None

    run_waiting_tasks()

    assert read_file(unused_name) is None


def test_a_person_saves_four_pictures_in_a_minute(user: User) -> None:
    client = sign_in(user)

    answers = [save_picture(client, make_photo((8, 8))).status_code for _ in range(5)]

    assert answers == [200] * 4 + [429]


@pytest.mark.parametrize("method", ["PUT", "DELETE"])
def test_a_visitor_has_no_picture(client: TestClient, method: str) -> None:
    assert client.request(method, PATH).status_code == 401
