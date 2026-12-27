from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pytest

from app.songs.schemas import Visibility
from app.users.models import User
from tests.playlists.samples import add_playlist
from tests.reports.samples import REPORTS, ask_question, report_person, report_song
from tests.samples import add_ready_song, change_user, sign_in


def test_a_person_reports_a_song_and_a_moderator_reads_it(
    user: User, other_user: User, moderator: User
) -> None:
    song = add_ready_song(other_user, visibility=Visibility.PUBLIC)
    body = report_song(song) | {"words": "  This is my song.  "}

    response = sign_in(user).post(REPORTS, json=body)

    assert response.status_code == 204

    [report] = sign_in(moderator).get(REPORTS).json()["items"]

    assert report == {
        "id": report["id"],
        "kind": "song",
        "reason": "harmful",
        "words": "This is my song.",
        "created_at": report["created_at"],
        "reporter": {"username": "kule_kahve", "name": "Kule Kahve", "picture": None},
        "song": {"id": str(song.public_id), "title": "Quiet Rain"},
        "playlist": None,
        "person": None,
        "decision": None,
        "decided_at": None,
    }


def test_a_person_and_a_question_can_be_sent(user: User, other_user: User, moderator: User) -> None:
    client = sign_in(user)

    assert client.post(REPORTS, json=report_person(other_user)).status_code == 204
    assert client.post(REPORTS, json=ask_question("How do I start?")).status_code == 204
    assert client.post(REPORTS, json=ask_question("How do I start?")).status_code == 204

    questions_and_person = sign_in(moderator).get(REPORTS).json()["items"]

    assert [report["kind"] for report in questions_and_person] == ["question", "question", "person"]
    assert questions_and_person[2]["person"]["username"] == other_user.username


@pytest.mark.parametrize(
    "body",
    [
        {"kind": "song"},
        {"kind": "song", "username": "deniz_kaya"},
        {"kind": "song", "song_id": str(uuid4()), "username": "deniz_kaya"},
        {"kind": "person", "username": "%"},
        {"kind": "playlist"},
        {"kind": "question", "words": "Hello", "song_id": str(uuid4())},
        {"kind": "question"},
        {"kind": "question", "words": "   "},
        {"kind": "picture"},
        {"kind": "question", "words": "a" * 1001},
        {"kind": "question", "words": "Hello", "reason": "boring"},
        {"kind": "person", "username": "deniz_kaya", "reason": "copyright"},
        {"kind": "person", "username": "deniz_kaya", "reason": "copyright", "words": "  "},
    ],
)
def test_a_report_has_exactly_the_target_of_its_kind_and_the_needed_words(
    user: User, body: dict[str, str]
) -> None:
    response = sign_in(user).post(REPORTS, json={"reason": "other"} | body)

    assert response.status_code == 422


def test_a_copyright_report_says_whose_work_it_is(user: User, other_user: User) -> None:
    body = report_person(other_user) | {"reason": "copyright", "words": "I wrote this song."}

    assert sign_in(user).post(REPORTS, json=body).status_code == 204


def test_what_a_person_cannot_see_cannot_be_reported(user: User, other_user: User) -> None:
    client = sign_in(user)
    private_song = add_ready_song(other_user)
    private_playlist = add_playlist(other_user)
    change_user(other_user, block_reason="Spam")

    for body in (
        report_song(private_song),
        report_person(other_user),
        {
            "kind": "playlist",
            "playlist_id": str(private_playlist.public_id),
            "reason": "spam",
        },
    ):
        assert client.post(REPORTS, json=body).status_code == 404


def test_a_second_report_waits_for_the_first_one(user: User, other_user: User) -> None:
    song = add_ready_song(other_user, visibility=Visibility.PUBLIC)
    body = report_song(song)
    client = sign_in(user)

    with ThreadPoolExecutor(max_workers=2) as threads:
        answers = list(threads.map(lambda _: client.post(REPORTS, json=body), range(2)))

    assert sorted(answer.status_code for answer in answers) == [204, 409]
    assert client.post(REPORTS, json=body).json()["code"] == "already_reported"
    assert sign_in(other_user).post(REPORTS, json=body).status_code == 204


def test_a_person_sends_ten_reports_in_an_hour(user: User, other_user: User) -> None:
    client = sign_in(user)
    answers = [client.post(REPORTS, json=ask_question(f"Number {n}")) for n in range(11)]

    assert [answer.status_code for answer in answers] == [204] * 10 + [429]
    assert sign_in(other_user).post(REPORTS, json=ask_question("Hello")).status_code == 204
