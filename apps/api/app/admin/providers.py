from pydantic import TypeAdapter
from sqlalchemy.orm import Session

from app.admin.models import ProviderKind
from app.admin.schemas import (
    ClaudeSettings,
    LanguageModelSettings,
    MusicSettings,
    OpenAiFormatSettings,
)
from app.admin.service import ServiceNotReady, find_provider
from app.clients.language_model.claude import ClaudeModel
from app.clients.language_model.openai_format import OpenAiFormatModel
from app.clients.language_model.service import (
    FOR_A_PLAN,
    WHILE_A_PERSON_WAITS,
    ChosenModel,
    LanguageModel,
    Pace,
    PhotoReader,
)
from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.clients.music.service import MusicAccountReader, MusicService
from app.core.security import decrypt

LANGUAGE_MODEL_SETTINGS: TypeAdapter[OpenAiFormatSettings | ClaudeSettings] = TypeAdapter(
    LanguageModelSettings
)


def connect_model(
    session: Session, kind: ProviderKind, pace: Pace
) -> OpenAiFormatModel | ClaudeModel:
    found = find_provider(session, kind)

    if found is None:
        raise ServiceNotReady

    provider, saved_key = found
    settings = LANGUAGE_MODEL_SETTINGS.validate_python(provider, from_attributes=True)
    chosen = ChosenModel(settings.model, decrypt(saved_key.encrypted_key), settings.extra_fields)

    match settings:
        case OpenAiFormatSettings():
            return OpenAiFormatModel(str(settings.address), chosen, pace)
        case ClaudeSettings():
            return ClaudeModel(chosen, pace)


def connect_photo_reader(session: Session) -> PhotoReader:
    return connect_model(session, ProviderKind.PHOTO, WHILE_A_PERSON_WAITS)


def connect_language_model(session: Session) -> LanguageModel:
    return connect_model(session, ProviderKind.TEXT, WHILE_A_PERSON_WAITS)


def connect_song_planner(session: Session) -> LanguageModel:
    return connect_model(session, ProviderKind.TEXT, FOR_A_PLAN)


def connect_elevenlabs(session: Session) -> ElevenLabsMusicService:
    found = find_provider(session, ProviderKind.MUSIC)

    if found is None:
        raise ServiceNotReady

    provider, saved_key = found
    settings = MusicSettings.model_validate(provider, from_attributes=True)

    return ElevenLabsMusicService(
        key=decrypt(saved_key.encrypted_key).get_secret_value(), model=settings.model
    )


def connect_music_service(session: Session) -> MusicService:
    return connect_elevenlabs(session)


def connect_music_account(session: Session) -> MusicAccountReader:
    return connect_elevenlabs(session)
