from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest
import sqlalchemy as sa
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy.orm import Session

from app.core.database import engine
from app.reports.models import Report
from app.songs.models import Song
from app.songs.schemas import Visibility
from app.songs.service import lock_own_song
from app.users.models import User
from tests.admin.samples import find_actions
from tests.playlists.samples import add_playlist, find_address
from tests.reports.samples import (
    REPORTS,
    add_playlist_report,
    add_report,
    add_song_report,
    find_news,
    find_report,
    report_song,
)
from tests.samples import add_ready_song, add_user, count_waiting_connections, sign_in, wait_until


def decide(client: TestClient, report: Report, decision: str) -> Response:
    return client.post(f"{REPORTS}/{report.public_id}/decision", json={"decision": decision})


def is_hidden(song: Song) -> bool:
    with Session(engine) as session:
        return session.get_one(Song, song.id).hidden_at is not None


def test_hiding_a_song_closes_all_its_reports_and_tells_everyone(
    user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    second_reporter = add_user(name="Ece")
    report = add_song_report(other_user, song)
    add_song_report(second_reporter, song)
    other_report = add_report(other_user, kind="question", words="Hello")
    client = sign_in(moderator)

    assert decide(client, report, "hide").status_code == 204

    assert is_hidden(song)
    assert sign_in(other_user).get(REPORTS).status_code == 403

    assert find_news(user) == [("content_hidden", song.id, None)]

    for reporter in (other_user, second_reporter):
        assert find_news(reporter) == [("report_accepted", song.id, None)]

    [open_report] = client.get(REPORTS).json()["items"]
    decided = client.get(REPORTS, params={"is_open": False}).json()["items"]

    assert open_report["id"] == str(other_report.public_id)
    assert [entry["decision"] for entry in decided] == ["hide", "hide"]
    assert all(entry["decided_at"] for entry in decided)
    assert find_actions() == [(moderator.username, "hide_content", str(song.public_id))]


def test_keeping_a_song_tells_only_the_reporter(
    user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    report = add_song_report(other_user, song)
    same_song = add_song_report(moderator, song)
    client = sign_in(moderator)

    assert decide(client, report, "keep").status_code == 204

    assert not is_hidden(song)
    assert find_news(user) == []
    assert find_news(other_user) == [("report_refused", song.id, None)]
    assert find_report(same_song.public_id).decision is None
    assert find_actions() == [(moderator.username, "decide_report", str(report.public_id))]


def test_a_song_that_is_shown_again_tells_its_maker_and_all_reporters(
    client: TestClient, user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    second_reporter = add_user(name="Ece")
    report = add_song_report(other_user, song)
    add_song_report(second_reporter, song)
    judge = sign_in(moderator)

    assert decide(judge, report, "hide").status_code == 204
    assert client.get(f"/api/songs/{song.public_id}").status_code == 404

    assert decide(judge, report, "show").status_code == 204
    assert client.get(f"/api/songs/{song.public_id}").status_code == 200

    decided = judge.get(REPORTS, params={"is_open": False}).json()["items"]

    assert [entry["decision"] for entry in decided] == ["show", "show"]
    assert find_news(user)[-1] == ("content_shown", song.id, None)

    for reporter in (other_user, second_reporter):
        assert find_news(reporter)[-1] == ("report_refused", song.id, None)

    assert [action for _, action, _ in find_actions()] == ["hide_content", "show_content"]
    assert {target for _, _, target in find_actions()} == {str(song.public_id)}


def test_a_song_can_be_hidden_a_second_time(user: User, other_user: User, moderator: User) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    first = add_song_report(other_user, song)
    client = sign_in(moderator)

    decide(client, first, "hide")
    decide(client, first, "show")
    second = add_song_report(other_user, song)

    assert decide(client, second, "hide").status_code == 204
    assert is_hidden(song)
    assert find_report(first.public_id).decision == "show"


@pytest.mark.parametrize("decision", [None, "keep"])
def test_only_hidden_content_is_shown_again(
    user: User, other_user: User, moderator: User, decision: str | None
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    report = add_song_report(other_user, song)
    client = sign_in(moderator)

    if decision is not None:
        decide(client, report, decision)

    refused = decide(client, report, "show")

    assert (refused.status_code, refused.json()["code"]) == (409, "nothing_to_show")
    assert find_news(user) == []


def test_a_person_and_a_question_are_never_shown_again(
    user: User, other_user: User, admin: User
) -> None:
    client = sign_in(admin)

    for report in (
        add_report(other_user, kind="person", person_id=user.id),
        add_report(user, kind="question", words="How do I start?"),
    ):
        assert decide(client, report, "show").json()["code"] == "nothing_to_show"
        assert find_report(report.public_id).decision is None


@pytest.mark.parametrize("decision", ["hide", "keep"])
def test_a_decision_and_the_deletion_of_the_song_do_not_stop_each_other(
    user: User, other_user: User, moderator: User, decision: str
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    report = add_song_report(other_user, song)
    client = sign_in(moderator)

    with ThreadPoolExecutor(max_workers=1) as threads:
        with Session(engine) as session, session.begin():
            own_song = lock_own_song(session, user, song.public_id)
            answer = threads.submit(decide, client, report, decision)

            wait_until(lambda: count_waiting_connections() == 1)

            session.delete(own_song)

        assert answer.result(10).status_code == 409


def test_a_new_title_of_a_song_that_became_private_stays_secret(
    user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    reporter, client = sign_in(other_user), sign_in(moderator)
    changes = {"title": "A secret title", "visibility": "private"}

    assert reporter.post(REPORTS, json=report_song(song)).status_code == 204
    assert sign_in(user).patch(f"/api/songs/{song.public_id}", json=changes).status_code == 200

    [report] = client.get(REPORTS).json()["items"]
    client.post(f"{REPORTS}/{report['id']}/decision", json={"decision": "keep"})
    [news] = reporter.get("/api/notifications").json()["items"]

    assert report["song"] == news["song"] == {"id": str(song.public_id), "title": "Quiet Rain"}


def test_a_song_that_is_hidden_already_is_no_news_for_its_maker(
    user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(user, hidden_at=sa.func.now())
    report = add_song_report(other_user, song)

    assert decide(sign_in(moderator), report, "hide").status_code == 204
    assert find_news(user) == []


def test_hiding_a_playlist_takes_it_away_and_tells_its_owner(
    client: TestClient, user: User, other_user: User, moderator: User
) -> None:
    playlist = add_playlist(user, visibility="public")
    address = find_address(playlist)
    report = {"kind": "playlist", "playlist_id": str(playlist.public_id), "reason": "spam"}

    assert sign_in(other_user).post(REPORTS, json=report).status_code == 204
    assert client.get(address).status_code == 200

    [found] = sign_in(moderator).get(REPORTS).json()["items"]
    decision = sign_in(moderator).post(
        f"{REPORTS}/{found['id']}/decision", json={"decision": "hide"}
    )

    assert found["playlist"] == {"id": str(playlist.public_id), "title": "Rainy Evening"}
    assert decision.status_code == 204
    assert client.get(address).status_code == 404
    assert find_news(user) == [("content_hidden", None, "Rainy Evening")]
    assert find_news(other_user) == [("report_accepted", None, "Rainy Evening")]


def test_a_playlist_is_shown_again(
    client: TestClient, user: User, other_user: User, moderator: User
) -> None:
    playlist = add_playlist(user, visibility="public")
    report = add_playlist_report(other_user, playlist)
    judge = sign_in(moderator)

    assert decide(judge, report, "hide").status_code == 204
    assert client.get(find_address(playlist)).status_code == 404
    assert decide(judge, report, "show").status_code == 204
    assert client.get(find_address(playlist)).status_code == 200


def test_a_report_about_a_deleted_playlist_can_still_be_closed(
    user: User, other_user: User, moderator: User
) -> None:
    playlist = add_playlist(user, visibility="public")
    report = add_playlist_report(other_user, playlist)
    client = sign_in(moderator)

    assert sign_in(user).delete(find_address(playlist)).status_code == 204
    assert decide(client, report, "hide").status_code == 204
    assert decide(client, report, "show").json()["code"] == "nothing_to_show"
    assert find_news(other_user) == [("report_accepted", None, "Rainy Evening")]
    assert find_news(user) == []

    address = find_address(playlist)

    assert sign_in(user).post(f"{address}/restore").status_code == 204
    assert client.get(address).status_code == 404
    assert decide(client, report, "show").status_code == 204
    assert client.get(address).status_code == 200


@pytest.mark.parametrize("decision", ["keep", "hide", "show"])
def test_only_an_admin_decides_about_a_person(
    user: User, other_user: User, moderator: User, decision: str
) -> None:
    report = add_report(other_user, kind="person", person_id=user.id)

    assert decide(sign_in(moderator), report, decision).json()["code"] == "not_allowed"
    assert find_report(report.public_id).decision is None


def test_an_admin_keeps_a_person_but_blocks_the_account_to_hide_it(
    user: User, other_user: User, admin: User
) -> None:
    report = add_report(other_user, kind="person", person_id=user.id)
    client = sign_in(admin)

    assert decide(client, report, "hide").json()["code"] == "nothing_to_hide"
    assert find_actions() == []
    assert decide(client, report, "keep").status_code == 204
    assert find_news(user) == []
    assert find_news(other_user) == [("report_refused", None, None)]


def test_a_question_is_closed_and_never_hidden(user: User, moderator: User) -> None:
    report = add_report(user, kind="question", words="How do I start?")
    client = sign_in(moderator)

    assert decide(client, report, "hide").json()["code"] == "nothing_to_hide"
    assert decide(client, report, "keep").status_code == 204
    assert find_news(user) == [("question_read", None, None)]


def test_a_report_gets_one_decision(user: User, other_user: User, moderator: User) -> None:
    song = add_ready_song(user, visibility=Visibility.PUBLIC)
    report = add_song_report(other_user, song)
    client = sign_in(moderator)

    with ThreadPoolExecutor(max_workers=2) as threads:
        answers = list(threads.map(lambda _: decide(client, report, "hide"), range(2)))

    assert sorted(answer.status_code for answer in answers) == [204, 409]
    assert decide(client, report, "keep").json()["code"] == "already_decided"
    assert len(find_news(user)) == len(find_news(other_user)) == 1


def test_an_unknown_report_is_not_found(moderator: User) -> None:
    client = sign_in(moderator)

    assert (
        client.post(f"{REPORTS}/{uuid4()}/decision", json={"decision": "keep"}).status_code == 404
    )


def test_a_person_without_a_role_decides_nothing(user: User, other_user: User) -> None:
    report = add_report(user, kind="question", words="Hello")

    assert decide(sign_in(other_user), report, "keep").status_code == 403
    assert find_report(report.public_id).decision is None
