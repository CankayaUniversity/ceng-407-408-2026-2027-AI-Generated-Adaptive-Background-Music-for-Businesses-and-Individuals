from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.database import engine
from app.notifications.models import Notification
from app.notifications.schemas import NotificationKind
from app.users.models import Follow, User
from tests.samples import add_user, change_user, sign_in

KULE = "/api/users/kule_kahve"


def find_news(user: User) -> list[tuple[NotificationKind, int | None]]:
    with Session(engine) as session:
        news = session.scalars(sa.select(Notification).where(Notification.user_id == user.id))

        return [(entry.kind, entry.person_id) for entry in news]


def let_time_pass(time: timedelta) -> None:
    with engine.begin() as connection:
        connection.execute(
            sa.update(Notification).values(created_at=Notification.created_at - time)
        )


def list_usernames(client: TestClient, address: str) -> list[str]:
    return [person["username"] for person in client.get(address).json()["items"]]


def test_a_person_follows_and_unfollows(user: User, other_user: User) -> None:
    del user

    follower = sign_in(other_user)

    assert follower.put(f"{KULE}/follow").status_code == 204
    assert follower.put(f"{KULE}/follow").status_code == 204
    assert list_usernames(follower, f"{KULE}/followers") == ["deniz_kaya"]
    assert list_usernames(follower, "/api/users/deniz_kaya/following") == ["kule_kahve"]
    assert list_usernames(follower, f"{KULE}/following") == []

    assert follower.delete(f"{KULE}/follow").status_code == 204
    assert follower.delete(f"{KULE}/follow").status_code == 204
    assert list_usernames(follower, f"{KULE}/followers") == []


def test_the_list_shows_the_newest_follower_first_and_fits_its_viewer(user: User) -> None:
    followers = [add_user(name=name) for name in ("First Person", "Second Person")]

    for follower in followers:
        sign_in(follower).put(f"{KULE}/follow")

    maker = sign_in(user)
    maker.put("/api/users/first_person/follow")

    second, first = maker.get(f"{KULE}/followers").json()["items"]

    assert (first["username"], first["is_followed"]) == ("first_person", True)
    assert (second["username"], second["is_followed"]) == ("second_person", False)

    seen_by_a_follower = sign_in(followers[0]).get(f"{KULE}/followers").json()["items"]

    assert [person["is_me"] for person in seen_by_a_follower] == [False, True]


def test_nobody_follows_the_own_account(user: User) -> None:
    answer = sign_in(user).put(f"{KULE}/follow")

    assert (answer.status_code, answer.json()["code"]) == (422, "wrong_input")
    assert find_news(user) == []


def test_a_new_follower_is_news_one_time_on_a_day(user: User, other_user: User) -> None:
    follower = sign_in(other_user)
    news = (NotificationKind.NEW_FOLLOWER, other_user.id)

    follower.put(f"{KULE}/follow")
    follower.put(f"{KULE}/follow")
    follower.delete(f"{KULE}/follow")
    follower.put(f"{KULE}/follow")

    assert find_news(user) == [news]

    follower.delete(f"{KULE}/follow")
    let_time_pass(timedelta(days=1))
    follower.put(f"{KULE}/follow")

    assert find_news(user) == [news, news]
    assert find_news(other_user) == []


def test_a_follower_is_news_again_after_a_person_clears_the_news(
    user: User, other_user: User
) -> None:
    reader, follower = sign_in(user), sign_in(other_user)

    follower.put(f"{KULE}/follow")

    [shown] = reader.get("/api/notifications").json()["items"]

    reader.delete("/api/notifications", params={"until": shown["created_at"]})
    follower.delete(f"{KULE}/follow")

    assert find_news(user) == []

    follower.put(f"{KULE}/follow")

    assert find_news(user) == [(NotificationKind.NEW_FOLLOWER, other_user.id)]


def test_each_new_follower_is_news(user: User, other_user: User) -> None:
    third = add_user(name="Third Person")

    sign_in(other_user).put(f"{KULE}/follow")
    sign_in(third).put(f"{KULE}/follow")

    assert [person_id for _, person_id in find_news(user)] == [other_user.id, third.id]


def test_a_person_who_does_not_want_it_gets_no_news(user: User, other_user: User) -> None:
    change_user(user, tells_about_followers=False)

    sign_in(other_user).put(f"{KULE}/follow")

    assert find_news(user) == []


def test_the_same_follow_at_the_same_time_is_one_follow_and_one_news(
    user: User, other_user: User
) -> None:
    follower = sign_in(other_user)

    with ThreadPoolExecutor(max_workers=6) as threads:
        answers = list(threads.map(lambda _: follower.put(f"{KULE}/follow"), range(6)))

    with Session(engine) as session:
        assert len(session.scalars(sa.select(Follow)).all()) == 1

    assert {answer.status_code for answer in answers} == {204}
    assert len(find_news(user)) == 1


def test_nobody_follows_a_blocked_person(user: User, other_user: User) -> None:
    change_user(user, block_reason="Spam")

    assert sign_in(other_user).put(f"{KULE}/follow").status_code == 404


@pytest.mark.parametrize(
    ("method", "page"),
    [("GET", "followers"), ("GET", "following"), ("PUT", "follow"), ("DELETE", "follow")],
)
def test_a_visitor_sees_no_followers_and_follows_nobody(
    method: str, page: str, client: TestClient, user: User
) -> None:
    del user

    assert client.request(method, f"{KULE}/{page}").status_code == 401
