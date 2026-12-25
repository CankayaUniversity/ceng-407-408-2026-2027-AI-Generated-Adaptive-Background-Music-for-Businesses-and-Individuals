from fastapi.testclient import TestClient

from app.users.models import User
from tests.browser.content import CONTENT, SamplePerson
from tests.samples import add_user, change_user, sign_in


def ask(client: TestClient, method: str, path: str, body: object = None) -> None:
    answer = client.request(method, f"/api{path}", json=body)

    if not answer.is_success:
        raise RuntimeError(method, path, answer.status_code, answer.text)


def add_person(sample: SamplePerson) -> User:
    person = add_user(sample.name, sample.role, sample.language)

    change_user(person, email=f"{sample.username}@example.com", username=sample.username)

    if sample.has_finished_onboarding:
        answers = sample.model_dump(
            mode="json",
            include={"bio", "favourite_styles", "venue_type", "has_finished_onboarding"},
        )

        ask(sign_in(person), "PATCH", "/users/me", answers)

    return person


def add_people() -> dict[str, User]:
    return {sample.key: add_person(sample) for sample in CONTENT.people}
