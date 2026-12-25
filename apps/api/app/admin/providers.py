from sqlalchemy.orm import Session

from app.admin.models import ProviderKind
from app.admin.schemas import LanguageModelSettings, MusicSettings
from app.admin.service import ServiceNotReady, find_provider
from app.clients.language_model import (
    LanguageModel,
    OpenAiLanguageModel,
    OpenAiSongPlanner,
    PhotoReader,
)
from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.clients.music.service import MusicAccountReader, MusicService
from app.core.security import decrypt


def connect_openai_format(
    session: Session,
    kind: ProviderKind,
    client: type[OpenAiLanguageModel] = OpenAiLanguageModel,
) -> OpenAiLanguageModel:
    found = find_provider(session, kind)

    if found is None:
        raise ServiceNotReady

    provider, saved_key = found
    settings = LanguageModelSettings.model_validate(provider, from_attributes=True)

    return client(
        address=str(settings.address),
        key=decrypt(saved_key.encrypted_key).get_secret_value(),
        model=settings.model,
        extra_fields=settings.extra_fields,
    )


def connect_photo_reader(session: Session) -> PhotoReader:
    return connect_openai_format(session, ProviderKind.PHOTO)


def connect_language_model(session: Session) -> LanguageModel:
    return connect_openai_format(session, ProviderKind.TEXT)


def connect_song_planner(session: Session) -> LanguageModel:
    return connect_openai_format(session, ProviderKind.TEXT, OpenAiSongPlanner)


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
