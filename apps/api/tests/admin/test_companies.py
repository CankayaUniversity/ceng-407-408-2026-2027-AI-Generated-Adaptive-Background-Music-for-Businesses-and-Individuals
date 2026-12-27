import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.admin.companies import name_company
from app.admin.mail import save_mail_account
from app.admin.schemas import NewClaudeSettings, NewMailAccount, NewOpenAiFormatSettings
from app.admin.service import write_provider
from app.core.database import engine
from app.users.models import User
from tests.samples import write_site_choices
from tests.songs.samples import save_music_settings

KEY = SecretStr("example-key-1234")


def save_language_model(kind: str, address: str) -> None:
    settings = NewOpenAiFormatSettings.model_validate(
        {
            "kind": kind,
            "service": "openai_format",
            "address": address,
            "model": "words-1",
            "extra_fields": {},
            "key": KEY,
        }
    )

    with Session(engine) as session, session.begin():
        write_provider(session, settings)


def save_claude(kind: str) -> None:
    settings = NewClaudeSettings.model_validate(
        {
            "kind": kind,
            "service": "anthropic",
            "model": "claude-1",
            "extra_fields": {},
            "key": KEY,
        }
    )

    with Session(engine) as session, session.begin():
        write_provider(session, settings)


def save_mail(admin: User, server: str, security: str) -> None:
    account = NewMailAccount.model_validate(
        {"server": server, "port": 587, "security": security, "sender": "music@example.com"}
    )

    with Session(engine) as session:
        save_mail_account(session, admin, account)


@pytest.mark.usefixtures("empty_database")
def test_a_new_site_names_nobody(client: TestClient) -> None:
    answer = client.get("/api/site")

    assert answer.status_code == 200
    assert answer.json() == {"operator": "", "contact_email": None, "companies": []}


def test_everyone_sees_who_runs_the_site_and_who_receives_data(
    client: TestClient, admin: User
) -> None:
    write_site_choices(operator="A student team", contact_email="team@example.com")
    save_mail(admin, "smtp.mail.example", "starttls")
    save_music_settings(songs_at_once=1)
    save_language_model("text", "https://api.deepseek.com")
    save_language_model("photo", "https://api.deepseek.com/v1")

    answer = client.get("/api/site")

    assert answer.json() == {
        "operator": "A student team",
        "contact_email": "team@example.com",
        "companies": [
            {"purpose": "photo", "name": "deepseek.com"},
            {"purpose": "text", "name": "deepseek.com"},
            {"purpose": "music", "name": "elevenlabs.io"},
            {"purpose": "mail", "name": "mail.example"},
        ],
    }
    assert "words-1" not in answer.text


def test_the_company_behind_claude_is_named(client: TestClient) -> None:
    write_site_choices()
    save_claude("photo")

    answer = client.get("/api/site")

    assert answer.json()["companies"] == [{"purpose": "photo", "name": "anthropic.com"}]
    assert "claude" not in answer.text


@pytest.mark.parametrize(
    "address", ["http://localhost:8080/v1", "http://192.168.1.20:8080", "http://llama:8080/v1"]
)
def test_a_local_address_is_no_company(client: TestClient, admin: User, address: str) -> None:
    write_site_choices()
    save_language_model("text", address)
    save_mail(admin, "mail", "none")

    assert client.get("/api/site").json()["companies"] == []


@pytest.mark.parametrize(
    ("host", "name"),
    [
        ("api.deepseek.com", "deepseek.com"),
        ("deepseek.com", "deepseek.com"),
        ("api.x.ai", "x.ai"),
        ("a.b.example.com", "b.example.com"),
        ("mail.example.com.tr", "example.com.tr"),
        ("example.com.tr", "example.com.tr"),
        ("8.8.8.8", "8.8.8.8"),
    ],
)
def test_a_company_has_the_name_of_its_domain(host: str, name: str) -> None:
    assert name_company(host) == name
