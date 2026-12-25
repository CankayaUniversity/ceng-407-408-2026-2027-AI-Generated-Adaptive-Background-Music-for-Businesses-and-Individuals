from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.auth.links import (
    LinkEnded,
    add_link,
    find_open_link,
    make_link_token,
    use_link,
    write_link_address,
)
from app.auth.models import EmailLink, LinkKind
from app.core.database import engine
from app.users.schemas import Role

EMAIL = "someone@example.com"

pytestmark = pytest.mark.usefixtures("empty_database")


def add(
    kind: LinkKind = LinkKind.SIGN_UP, role: Role | None = None, email: str = EMAIL
) -> EmailLink:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        return add_link(session, kind, email, role)


def use(link: EmailLink, kind: LinkKind | None = None) -> str:
    with Session(engine) as session, session.begin():
        return use_link(session, kind or link.kind, make_link_token(link)).email


def is_used_now(link: EmailLink) -> bool:
    try:
        use(link)
    except LinkEnded:
        return False

    return True


def change_links(**values: object) -> None:
    with engine.begin() as connection:
        connection.execute(sa.update(EmailLink).values(values))


@pytest.mark.parametrize(
    ("kind", "role", "length"),
    [
        (LinkKind.SIGN_UP, None, timedelta(hours=24)),
        (LinkKind.SIGN_UP, Role.USER, timedelta(days=7)),
        (LinkKind.RESET, None, timedelta(minutes=30)),
    ],
    ids=["sign-up", "invitation", "password"],
)
def test_each_link_has_its_own_length(kind: LinkKind, role: Role | None, length: timedelta) -> None:
    link = add(kind, role)

    assert abs(link.ends_at - datetime.now(UTC) - length) < timedelta(minutes=1)


@pytest.mark.parametrize(
    ("kind", "page"), [(LinkKind.SIGN_UP, "sign-up"), (LinkKind.RESET, "reset-password")]
)
def test_the_token_is_after_the_number_sign(kind: LinkKind, page: str) -> None:
    link = add(kind)

    address = write_link_address("https://music.example.com", link)

    assert address == f"https://music.example.com/{page}#{make_link_token(link)}"
    assert 20 <= len(make_link_token(link)) <= 100


def test_a_link_works_one_time() -> None:
    link = add()

    assert use(link) == EMAIL
    assert not is_used_now(link)


def test_a_link_works_one_time_for_many_requests_at_once() -> None:
    link = add()

    with ThreadPoolExecutor(max_workers=8) as threads:
        results = list(threads.map(lambda _: is_used_now(link), range(8)))

    assert results.count(True) == 1


def test_two_links_of_one_email_work_one_time_together() -> None:
    links = [add(), add(role=Role.ADMIN)]

    with ThreadPoolExecutor(max_workers=2) as threads:
        results = list(threads.map(is_used_now, links))

    assert results.count(True) == 1


def test_a_used_link_leaves_other_people_and_other_kinds_alone() -> None:
    used, of_another_person, of_another_kind = (
        add(),
        add(email="other@example.com"),
        add(LinkKind.RESET),
    )

    use(used)

    assert is_used_now(of_another_person)
    assert is_used_now(of_another_kind)


def test_a_link_ends_with_its_time() -> None:
    link = add()

    change_links(ends_at=datetime.now(UTC))

    assert not is_used_now(link)


def test_a_link_opens_only_its_own_page() -> None:
    link = add(LinkKind.RESET)

    with pytest.raises(LinkEnded):
        use(link, LinkKind.SIGN_UP)


def test_the_id_of_a_link_is_not_enough() -> None:
    link = add()
    token = make_link_token(link)

    wrong_tokens = [
        "",
        link.public_id.hex,
        link.public_id.hex + "0" * 64,
        uuid4().hex + token[32:],
        token[:-2],
        token + "00",
        "not a token at all",
    ]

    with Session(engine) as session:
        for wrong_token in wrong_tokens:
            with pytest.raises(LinkEnded):
                find_open_link(session, link.kind, wrong_token)

        assert find_open_link(session, link.kind, token).id == link.id
