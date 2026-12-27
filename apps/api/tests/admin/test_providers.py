import json
from collections.abc import Callable
from decimal import Decimal

import pytest
import sqlalchemy as sa
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.admin.models import Provider, SiteSettings
from app.admin.providers import (
    connect_language_model,
    connect_music_service,
    connect_photo_reader,
    connect_song_planner,
)
from app.admin.schemas import (
    ChangedBudget,
    NewClaudeSettings,
    NewMusicSettings,
    NewOpenAiFormatSettings,
)
from app.admin.service import (
    FIRST_SITE_CHOICES,
    ServiceNotReady,
    find_monthly_budget,
    find_providers,
    read_key,
    save_budget,
    write_provider,
)
from app.clients.language_model import claude, openai_format
from app.clients.language_model.claude import ClaudeModel
from app.clients.language_model.openai_format import OpenAiFormatModel
from app.clients.language_model.service import WHILE_A_PERSON_WAITS, ChosenModel
from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.core.database import engine
from app.core.errors import WrongInput

KEY = "example-key-1234"
OTHER_KEY = "another-key-5678"
ADDRESS = "https://models.example/v1"

LANGUAGE_MODEL = {
    "kind": "text",
    "service": "openai_format",
    "address": ADDRESS,
    "model": "words-1",
    "extra_fields": {"thinking": {"type": "disabled"}},
    "key": KEY,
}
CLAUDE = {
    "kind": "text",
    "service": "anthropic",
    "model": "claude-1",
    "extra_fields": {"service_tier": "auto"},
    "key": KEY,
}
MUSIC = {
    "kind": "music",
    "service": "elevenlabs",
    "model": "music-1",
    "songs_at_once": 2,
    "key": KEY,
}

pytestmark = pytest.mark.usefixtures("empty_database")


def save_language_model(**changes: object) -> None:
    settings = NewOpenAiFormatSettings.model_validate(LANGUAGE_MODEL | changes)

    with Session(engine) as session, session.begin():
        write_provider(session, settings)


def save_claude(**changes: object) -> None:
    settings = NewClaudeSettings.model_validate(CLAUDE | changes)

    with Session(engine) as session, session.begin():
        write_provider(session, settings)


def save_music(**changes: object) -> None:
    settings = NewMusicSettings.model_validate(MUSIC | changes)

    with Session(engine) as session, session.begin():
        write_provider(session, settings)


def find_key(kind: str) -> str | None:
    with Session(engine) as session:
        key = read_key(session, kind)

    return None if key is None else key.get_secret_value()


def connect_text() -> OpenAiFormatModel:
    with Session(engine) as session:
        language_model = connect_language_model(session)

    assert isinstance(language_model, OpenAiFormatModel)

    return language_model


def connect_claude() -> ClaudeModel:
    with Session(engine) as session:
        language_model = connect_language_model(session)

    assert isinstance(language_model, ClaudeModel)

    return language_model


def read_choice(chosen: ChosenModel) -> tuple[str, str, dict[str, object]]:
    return chosen.name, chosen.key.get_secret_value(), chosen.extra_fields


def test_saved_settings_can_be_read_without_the_key() -> None:
    save_language_model()
    save_music()

    with Session(engine) as session:
        music, text = find_providers(session)

    assert text.model_dump(mode="json", exclude={"changed_at"}) == {
        "settings": {name: value for name, value in LANGUAGE_MODEL.items() if name != "key"},
        "last_four": "1234",
    }
    assert music.model_dump(mode="json", exclude={"changed_at"}) == {
        "settings": {name: value for name, value in MUSIC.items() if name != "key"},
        "last_four": "1234",
    }
    assert KEY not in repr([music, text])


def test_the_language_model_gets_the_saved_settings() -> None:
    save_language_model()

    language_model = connect_text()

    assert language_model.address == ADDRESS
    assert language_model.pace == WHILE_A_PERSON_WAITS
    assert read_choice(language_model.chosen) == (
        "words-1",
        KEY,
        {"thinking": {"type": "disabled"}},
    )


def test_claude_gets_the_saved_settings() -> None:
    save_claude()

    language_model = connect_claude()

    assert language_model.pace == WHILE_A_PERSON_WAITS
    assert read_choice(language_model.chosen) == ("claude-1", KEY, {"service_tier": "auto"})


def test_the_choice_of_a_model_never_shows_its_key() -> None:
    save_claude()

    assert KEY not in repr(connect_claude().chosen)


def test_photos_and_text_have_their_own_settings() -> None:
    save_language_model()
    save_language_model(kind="photo", model="pictures-1", key=OTHER_KEY)

    with Session(engine) as session:
        photo_reader = connect_photo_reader(session)

    assert isinstance(photo_reader, OpenAiFormatModel)
    assert read_choice(photo_reader.chosen)[:2] == ("pictures-1", OTHER_KEY)
    assert read_choice(connect_text().chosen)[:2] == ("words-1", KEY)


def test_photos_and_text_can_have_different_services() -> None:
    save_claude(kind="photo")
    save_language_model()

    with Session(engine) as session:
        photo_reader = connect_photo_reader(session)

    assert isinstance(photo_reader, ClaudeModel)
    assert connect_text().address == ADDRESS


@pytest.mark.parametrize("save", [save_language_model, save_claude])
def test_the_song_planner_uses_the_model_for_texts_with_more_time(
    save: Callable[[], None],
) -> None:
    save()

    with Session(engine) as session:
        planner = connect_song_planner(session)
        language_model = connect_language_model(session)

    assert isinstance(planner, OpenAiFormatModel | ClaudeModel)
    assert isinstance(language_model, type(planner))
    assert planner.chosen == language_model.chosen
    assert (language_model.pace.seconds, planner.pace.seconds) == (12, 60)


def test_the_music_service_gets_the_saved_settings() -> None:
    save_music()

    with Session(engine) as session:
        music_service = connect_music_service(session)

    assert isinstance(music_service, ElevenLabsMusicService)
    assert (music_service.model, music_service.key) == ("music-1", KEY)


@pytest.mark.parametrize(
    "connect",
    [
        connect_photo_reader,
        connect_language_model,
        connect_song_planner,
        connect_music_service,
    ],
)
def test_a_service_without_settings_is_not_ready(connect: Callable[[Session], object]) -> None:
    with Session(engine) as session, pytest.raises(ServiceNotReady):
        connect(session)


def test_a_service_without_its_key_is_not_ready() -> None:
    save_music()

    with engine.begin() as connection:
        connection.execute(sa.text("DELETE FROM saved_keys"))

    with Session(engine) as session, pytest.raises(ServiceNotReady):
        connect_music_service(session)

    with pytest.raises(WrongInput):
        save_music(key=None)


def test_the_first_settings_need_a_key() -> None:
    with pytest.raises(WrongInput):
        save_language_model(key=None)

    with Session(engine) as session:
        assert find_providers(session) == []


def test_the_key_stays_when_only_the_model_and_the_extra_fields_change() -> None:
    save_language_model()
    save_language_model(model="words-2", extra_fields={}, key=None)

    language_model = connect_text()

    assert read_choice(language_model.chosen) == ("words-2", KEY, {})


def test_the_old_key_never_goes_to_a_new_address() -> None:
    save_language_model()

    with pytest.raises(WrongInput):
        save_language_model(address="https://other.example/v1", key=None)

    assert connect_text().address == ADDRESS

    save_language_model(address="https://other.example/v1", key=OTHER_KEY)

    assert find_key("text") == OTHER_KEY


def test_the_old_key_never_goes_to_another_service() -> None:
    save_language_model()

    with pytest.raises(WrongInput):
        save_claude(key=None)

    assert connect_text().address == ADDRESS

    save_claude(key=OTHER_KEY)

    with pytest.raises(WrongInput):
        save_language_model(key=None)

    assert read_choice(connect_claude().chosen)[1] == OTHER_KEY


def test_a_new_service_leaves_nothing_of_the_old_one() -> None:
    save_language_model()
    save_claude()

    with engine.connect() as connection:
        assert connection.scalar(sa.select(Provider.address)) is None

    save_language_model()

    assert connect_text().address == ADDRESS


def test_the_key_of_claude_stays_when_only_the_model_changes() -> None:
    save_claude()
    save_claude(model="claude-2", key=None)

    assert read_choice(connect_claude().chosen)[:2] == ("claude-2", KEY)


@pytest.mark.parametrize(
    "address",
    [
        "https://api.example.com",
        "http://localhost:8080/v1",
        "http://llama:8080/v1",
        "http://127.0.0.1:8080",
        "http://10.1.2.3/v1",
        "http://172.16.0.1/v1",
        "http://192.168.1.20:8080/v1",
        "http://[::1]:8080/v1",
        "http://[fd00::1]/v1",
    ],
)
def test_an_encrypted_or_a_local_address_is_accepted(address: str) -> None:
    save_language_model(address=address)

    assert find_key("text") == KEY


@pytest.mark.parametrize(
    "address",
    [
        "http://api.example.com/v1",
        "http://8.8.8.8/v1",
        "http://134744072/v1",
        "http://169.254.169.254/v1",
        "http://172.32.0.1/v1",
        "http://[2001:db8::1]/v1",
        "http://[::ffff:8.8.8.8]/v1",
        "http://localhost.example.com/v1",
        "http://localhost@example.com/v1",
        "https://user@example.com/v1",
        "https://user:password@example.com/v1",
        "https://:password@example.com/v1",
        "https://example.com/v1?key=value",
        "https://example.com/v1?",
        "https://example.com/v1#part",
        "https://example.com/v1#",
        "ftp://example.com/v1",
        "example.com/v1",
        "",
    ],
)
def test_another_address_is_refused(address: str) -> None:
    with pytest.raises(ValidationError):
        save_language_model(address=address)


@pytest.mark.parametrize("name", sorted(openai_format.OWN_FIELDS))
def test_an_extra_field_cannot_replace_an_own_field(name: str) -> None:
    with pytest.raises(ValidationError):
        save_language_model(extra_fields={name: "other"})


@pytest.mark.parametrize("name", sorted(claude.OWN_FIELDS))
def test_an_extra_field_cannot_replace_an_own_field_of_claude(name: str) -> None:
    with pytest.raises(ValidationError):
        save_claude(extra_fields={name: "other"})


def test_the_own_fields_have_the_important_names() -> None:
    assert {"model", "messages", "response_format", "stream"} <= openai_format.OWN_FIELDS
    assert {"model", "messages", "system", "output_config", "stream"} <= claude.OWN_FIELDS


def test_an_extra_field_must_be_correct_json() -> None:
    text = json.dumps(LANGUAGE_MODEL | {"extra_fields": {"top_p": float("nan")}})

    with pytest.raises(ValidationError):
        NewOpenAiFormatSettings.model_validate_json(text)


@pytest.mark.parametrize(
    "changes",
    [
        {"model": ""},
        {"model": " "},
        {"model": None},
        {"service": "elevenlabs"},
        {"kind": "music"},
        {"kind": "covers"},
        {"address": None},
        {"extra_fields": None},
        {"extra_fields": {"stop": ["\x00"]}},
        {"key": ""},
        {"key": "two words"},
        {"key": "schlüssel"},
        {"other": "field"},
    ],
)
def test_wrong_settings_are_refused(changes: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        save_language_model(**changes)


@pytest.mark.parametrize("name", ["kind", "service", "address", "model", "extra_fields"])
def test_missing_settings_are_refused(name: str) -> None:
    settings = {key: value for key, value in LANGUAGE_MODEL.items() if key != name}

    with pytest.raises(ValidationError):
        NewOpenAiFormatSettings.model_validate(settings)


@pytest.mark.parametrize(
    "changes",
    [
        {"model": ""},
        {"service": "openai_format"},
        {"kind": "music"},
        {"address": ADDRESS},
        {"extra_fields": None},
        {"extra_fields": {"stop_sequences": ["\x00"]}},
        {"key": "two words"},
    ],
)
def test_wrong_settings_of_claude_are_refused(changes: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        save_claude(**changes)


@pytest.mark.parametrize("number", [0, 4, -1, 1.5, None, ""])
def test_a_wrong_number_of_songs_is_refused(number: object) -> None:
    with pytest.raises(ValidationError):
        save_music(songs_at_once=number)


def test_the_number_of_songs_has_no_default() -> None:
    settings = {name: value for name, value in MUSIC.items() if name != "songs_at_once"}

    with pytest.raises(ValidationError):
        NewMusicSettings.model_validate(settings)


def test_music_has_no_address() -> None:
    with pytest.raises(ValidationError):
        save_music(address=ADDRESS)


@pytest.mark.parametrize("changes", [{"key": f"{KEY} ü"}, {"address": f"http://{KEY}@a.example"}])
def test_an_error_does_not_show_the_key(changes: dict[str, str]) -> None:
    with pytest.raises(ValidationError) as caught:
        save_language_model(**changes)

    assert KEY not in str(caught.value)
    assert KEY not in repr(caught.value)


def test_the_key_is_not_in_the_logs_or_the_settings(caplog: pytest.LogCaptureFixture) -> None:
    caplog.set_level("DEBUG")

    save_language_model()
    save_music()
    connect_text()

    settings = NewMusicSettings.model_validate(MUSIC)

    assert KEY not in caplog.text
    assert KEY not in repr(settings)
    assert KEY not in settings.model_dump_json()


def test_the_key_and_the_settings_are_saved_together(monkeypatch: pytest.MonkeyPatch) -> None:
    save_language_model()

    def fail(*_: object) -> None:
        raise ZeroDivisionError

    monkeypatch.setattr("app.admin.service.write_key", fail)

    with pytest.raises(ZeroDivisionError):
        save_language_model(address="https://other.example/v1", key=OTHER_KEY)

    assert connect_text().address == ADDRESS
    assert find_key("text") == KEY


@pytest.mark.parametrize(
    "provider",
    [
        {"kind": "music", "service": "elevenlabs", "address": ADDRESS, "songs_at_once": 2},
        {"kind": "music", "service": "openai_format", "songs_at_once": 2},
        {"kind": "music", "service": "elevenlabs"},
        {"kind": "music", "service": "elevenlabs", "songs_at_once": 0},
        {"kind": "music", "service": "elevenlabs", "songs_at_once": 4},
        {"kind": "text", "service": "openai_format"},
        {"kind": "text", "service": "openai_format", "address": ADDRESS},
        {"kind": "text", "service": "openai_format", "extra_fields": "{}"},
        {"kind": "text", "service": "anthropic"},
        {"kind": "text", "service": "anthropic", "address": ADDRESS, "extra_fields": "{}"},
        {"kind": "music", "service": "anthropic", "extra_fields": "{}", "songs_at_once": 2},
        {"kind": "music", "service": "elevenlabs", "extra_fields": "{}", "songs_at_once": 2},
    ],
)
def test_the_database_refuses_incomplete_settings(provider: dict[str, object]) -> None:
    columns = {"address": None, "extra_fields": None, "songs_at_once": None} | provider

    add = sa.text(
        "INSERT INTO providers (kind, service, address, model, extra_fields, songs_at_once)"
        " VALUES (:kind, :service, :address, 'm', CAST(:extra_fields AS jsonb), :songs_at_once)"
    )

    with pytest.raises(IntegrityError), engine.begin() as connection:
        connection.execute(add, columns)


def save_dollars(budget: str | None) -> None:
    with Session(engine) as session:
        save_budget(session, ChangedBudget.model_validate({"monthly_budget": budget}))


def read_dollars() -> Decimal | None:
    with Session(engine) as session:
        return find_monthly_budget(session)


def test_the_budget_can_be_saved_changed_and_removed() -> None:
    assert read_dollars() is None

    save_dollars("20.50")
    assert read_dollars() == Decimal("20.50")

    save_dollars("0")
    assert read_dollars() == Decimal(0)

    save_dollars(None)
    assert read_dollars() is None

    with Session(engine) as session:
        assert session.scalars(sa.select(sa.func.count()).select_from(SiteSettings)).one() == 1


@pytest.mark.parametrize("budget", ["-0.01", "1.001", "NaN", "Infinity", "100000000", "", "ten"])
def test_a_wrong_budget_is_refused(budget: str) -> None:
    with pytest.raises(ValidationError):
        save_dollars(budget)


def test_the_database_has_one_row_for_the_budget() -> None:
    save_dollars("1")

    second_row = FIRST_SITE_CHOICES.model_dump() | {"is_only_row": False}

    with pytest.raises(IntegrityError, match="only_one_row"), engine.begin() as connection:
        connection.execute(sa.insert(SiteSettings).values(second_row))


def test_a_read_provider_is_checked_again() -> None:
    save_language_model()

    with engine.begin() as connection:
        connection.execute(sa.update(Provider).values(address="http://example.com"))

    with pytest.raises(ValidationError):
        connect_text()
