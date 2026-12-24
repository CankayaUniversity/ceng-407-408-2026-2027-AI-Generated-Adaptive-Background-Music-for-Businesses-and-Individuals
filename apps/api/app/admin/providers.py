from sqlalchemy.orm import Session

from app.admin.models import ProviderKind
from app.admin.schemas import LanguageModelSettings, MusicSettings
from app.admin.service import ServiceNotReady, find_provider
from app.clients.language_model import LanguageModel, OpenAiLanguageModel, PhotoReader
from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.clients.music.service import MusicService
from app.core.security import decrypt


def connect_openai_format(session: Session, kind: ProviderKind) -> OpenAiLanguageModel:
    found = find_provider(session, kind)

    if found is None:
        raise ServiceNotReady

    provider, saved_key = found
    settings = LanguageModelSettings.model_validate(provider, from_attributes=True)

    return OpenAiLanguageModel(
        address=str(settings.address),
        key=decrypt(saved_key.encrypted_key).get_secret_value(),
        model=settings.model,
        extra_fields=settings.extra_fields,
    )


def connect_photo_reader(session: Session) -> PhotoReader:
    return connect_openai_format(session, ProviderKind.PHOTO)


def connect_language_model(session: Session) -> LanguageModel:
    return connect_openai_format(session, ProviderKind.TEXT)


def connect_music_service(session: Session) -> MusicService:
    found = find_provider(session, ProviderKind.MUSIC)

    if found is None:
        raise ServiceNotReady

    provider, saved_key = found
    settings = MusicSettings.model_validate(provider, from_attributes=True)

    return ElevenLabsMusicService(
        key=decrypt(saved_key.encrypted_key).get_secret_value(), model=settings.model
    )
