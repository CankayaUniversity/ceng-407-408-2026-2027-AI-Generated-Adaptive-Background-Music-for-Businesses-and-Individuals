from uuid import uuid4

import pytest
import sqlalchemy as sa
from sqlalchemy.exc import IntegrityError

from app.core.database import engine
from app.users.models import User
from tests.playlists.samples import add_playlist
from tests.reports.samples import add_playlist_report, add_report


@pytest.mark.parametrize(
    "values",
    [
        {"kind": "song"},
        {"kind": "person"},
        {"kind": "playlist"},
        {"kind": "playlist", "playlist_public_id": uuid4()},
        {"kind": "song", "playlist_public_id": uuid4(), "playlist_title": "Rain"},
        {"kind": "question"},
        {"kind": "question", "words": "Hello", "decision": "hide", "decided_at": sa.func.now()},
        {"kind": "question", "words": "Hello", "decision": "show", "decided_at": sa.func.now()},
        {"kind": "question", "words": "Hello", "decision": "keep"},
        {"kind": "question", "words": "Hello", "decided_at": sa.func.now()},
    ],
)
def test_the_database_refuses_a_report_that_does_not_fit(
    user: User, values: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError):
        add_report(user, **values)


def test_only_content_can_be_shown_again(user: User, other_user: User) -> None:
    with pytest.raises(IntegrityError):
        add_report(
            user, kind="person", person_id=other_user.id, decision="show", decided_at=sa.func.now()
        )


def test_a_playlist_has_one_open_report_of_a_person(user: User, other_user: User) -> None:
    playlist = add_playlist(user)

    add_playlist_report(user, playlist)
    add_playlist_report(other_user, playlist)

    with pytest.raises(IntegrityError):
        add_playlist_report(user, playlist)


def test_the_reports_of_a_deleted_person_go_away(user: User, other_user: User) -> None:
    add_report(other_user, kind="person", person_id=user.id)
    add_report(user, kind="question", words="Hello")

    with engine.begin() as connection:
        connection.execute(sa.delete(User).where(User.id == user.id))

        assert connection.scalar(sa.text("SELECT count(*) FROM reports")) == 0
