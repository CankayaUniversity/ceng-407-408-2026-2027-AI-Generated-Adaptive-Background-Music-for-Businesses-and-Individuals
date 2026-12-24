from collections.abc import Callable, Iterator
from contextlib import contextmanager
from decimal import Decimal
from time import monotonic, sleep
from typing import NoReturn

import sqlalchemy as sa
from sqlalchemy.orm import Session

from app.admin.service import ServiceNotReady
from app.clients.language_model import (
    LanguageModel,
    LanguageModelRefused,
    LanguageModelUnavailable,
)
from app.clients.music.service import (
    MadeSong,
    MusicError,
    MusicService,
    PromptRefused,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
)
from app.clients.storage import (
    FileType,
    StorageUnavailable,
    create_file_name,
    delete_file,
    read_file,
    save_file,
)
from app.core.database import engine
from app.songs.audio import find_length_ms, is_good_audio
from app.songs.budget import fits_in_budget, round_cost
from app.songs.lock import lock_song
from app.songs.models import FailureReason, Song, SongState, Work, WorkError, WorkKind
from app.songs.planning import (
    ArtistNameRefused,
    HarmfulTextRefused,
    UnreadableSongPlan,
    plan_song,
)
from app.songs.schemas import RECENT_TITLES, SongRequest, SongWishes
from app.songs.states import change_state, fail_song
from app.songs.work import count_errors, end_interrupted_work, end_work, has_no_tries_left

SECONDS_BETWEEN_SAVES = (1, 2, 4, 8, 16)
LAST_SECOND_TO_SAVE_AGAIN = 35

type Connect[Service] = Callable[[Session], Service]


class TryAgainLater(Exception):
    pass


class SongNotInWork(Exception):
    pass


@contextmanager
def open_song(song_id: int) -> Iterator[tuple[Session, Song]]:
    with Session(engine, expire_on_commit=False) as session, session.begin():
        yield session, session.get_one(Song, song_id, with_for_update=True)


def check_in_work(song: Song) -> None:
    if song.state is not SongState.WORKING:
        raise SongNotInWork


def start_work(song_id: int, work: Work) -> int:
    with open_song(song_id) as (session, song):
        check_in_work(song)

        session.add(work)

    return work.id


class RecordedLanguageModel:
    def __init__(self, language_model: LanguageModel, song_id: int) -> None:
        self.service = language_model.service
        self.model = language_model.model
        self.language_model = language_model
        self.song_id = song_id

    def ask_about_text(self, instructions: str, text: str) -> str:
        work_id = start_work(
            self.song_id,
            Work(
                song_id=self.song_id,
                kind=WorkKind.PLAN,
                service=self.service,
                model=self.model,
            ),
        )

        try:
            answer = self.language_model.ask_about_text(instructions, text)
        except LanguageModelUnavailable:
            self.end(work_id, WorkError.UNREACHABLE)
            raise
        except LanguageModelRefused:
            self.end(work_id, WorkError.REFUSED)
            raise

        self.end(work_id, None)

        return answer

    def end(self, work_id: int, error: WorkError | None) -> None:
        with open_song(self.song_id) as (session, _):
            end_work(session.get_one(Work, work_id), error)


def take_song(song_id: int) -> Song:
    with open_song(song_id) as (session, song):
        interrupted = end_interrupted_work(session, song)

        if song.state is SongState.WAITING:
            change_state(song, SongState.WORKING)

        if song.state is SongState.WORKING:
            if WorkKind.MUSIC in interrupted:
                change_state(song, SongState.NEEDS_REVIEW)
            elif has_no_tries_left(session, song):
                fail_song(song, FailureReason.OTHER)

    check_in_work(song)

    return song


def make_request(song: Song) -> SongRequest:
    recent_titles = (
        sa.select(Song.title)
        .where(Song.title.is_not(None), Song.id != song.id)
        .order_by(Song.created_at.desc(), Song.id.desc())
        .limit(RECENT_TITLES)
    )

    with Session(engine) as session:
        titles = session.scalars(recent_titles).all()

    wishes = SongWishes.model_validate(song, from_attributes=True)

    return SongRequest.model_validate(wishes.model_dump() | {"recent_titles": titles})


def fail_without_music(song_id: int, reason: FailureReason) -> NoReturn:
    with open_song(song_id) as (_, song):
        check_in_work(song)

        fail_song(song, reason)

    raise SongNotInWork


def stop_without_language_model(song_id: int) -> NoReturn:
    with open_song(song_id) as (session, song):
        check_in_work(song)

        if has_no_tries_left(session, song):
            fail_song(song, FailureReason.OTHER)

    check_in_work(song)

    raise TryAgainLater


def make_prompt(language_model: LanguageModel, song: Song) -> str:
    recorded = RecordedLanguageModel(language_model, song.id)

    try:
        song_plan = plan_song(recorded, make_request(song))
    except LanguageModelUnavailable:
        stop_without_language_model(song.id)
    except ArtistNameRefused:
        fail_without_music(song.id, FailureReason.ARTIST_NAME)
    except HarmfulTextRefused:
        fail_without_music(song.id, FailureReason.HARMFUL_TEXT)
    except UnreadableSongPlan, LanguageModelRefused:
        fail_without_music(song.id, FailureReason.OTHER)

    with open_song(song.id) as (_, saved):
        check_in_work(saved)

        saved.title = song_plan.title
        saved.prompt = song_plan.prompt

    return song_plan.prompt


def find_work_error(error: MusicError) -> WorkError:
    match error:
        case PromptRefused():
            return WorkError.PROMPT_REFUSED
        case ServiceBusy():
            return WorkError.BUSY
        case ServiceUnreachable():
            return WorkError.UNREACHABLE
        case ServiceRefused():
            return WorkError.REFUSED
        case ResultUnknown():
            return WorkError.RESULT_UNKNOWN
        case _:
            raise error


def find_next_prompt(session: Session, song: Song, error: PromptRefused) -> str | None:
    is_first_refusal = count_errors(session, song, WorkError.PROMPT_REFUSED) == 1

    return error.suggestion if is_first_refusal else None


def stop_after_error(session: Session, song: Song, error: MusicError) -> None:
    match error:
        case ResultUnknown():
            change_state(song, SongState.NEEDS_REVIEW)
        case ServiceBusy() | ServiceUnreachable():
            if has_no_tries_left(session, song):
                fail_song(song, FailureReason.OTHER)
        case _:
            fail_song(song, FailureReason.OTHER)


def end_music_with_error(song_id: int, work_id: int, error: MusicError) -> str:
    work_error = find_work_error(error)

    with open_song(song_id) as (session, song):
        end_work(session.get_one(Work, work_id), work_error)

        if isinstance(error, PromptRefused) and song.state is SongState.WORKING:
            next_prompt = find_next_prompt(session, song, error)
        else:
            next_prompt = None

        if next_prompt:
            song.prompt = next_prompt
        elif song.state is SongState.WORKING:
            stop_after_error(session, song, error)

    check_in_work(song)

    if next_prompt:
        return next_prompt

    raise TryAgainLater


def save_result(song_id: int, work_id: int, made: MadeSong, real_length_ms: int) -> str:
    file_name = create_file_name()

    with open_song(song_id) as (session, song):
        is_good = is_good_audio(made.audio, real_length_ms, song.length_ms)

        end_work(session.get_one(Work, work_id), None if is_good else WorkError.WRONG_AUDIO)

        song.service_song_id = made.service_id
        song.real_length_ms = real_length_ms

        if song.state is SongState.WORKING:
            if made.audio:
                song.file_name = file_name
            else:
                change_state(song, SongState.NEEDS_REVIEW)

    check_in_work(song)

    return file_name


def find_cost(music_service: MusicService, song: Song) -> Decimal:
    return round_cost(music_service.find_price(song.length_ms))


def check_budget(music_service: MusicService, song: Song) -> None:
    with open_song(song.id) as (session, saved):
        check_in_work(saved)

        if not fits_in_budget(session, find_cost(music_service, song)):
            fail_song(saved, FailureReason.UNAVAILABLE)

    check_in_work(saved)


def start_paid_work(music_service: MusicService, song: Song) -> int:
    cost = find_cost(music_service, song)

    work = Work(
        song_id=song.id,
        kind=WorkKind.MUSIC,
        service=music_service.name,
        model=music_service.model,
        cost=cost,
    )

    with open_song(song.id) as (session, saved):
        check_in_work(saved)

        if fits_in_budget(session, cost):
            session.add(work)
        else:
            fail_song(saved, FailureReason.UNAVAILABLE)

    check_in_work(saved)

    return work.id


def make_music(music_service: MusicService, song: Song, prompt: str) -> tuple[str, bytes]:
    work_id = start_paid_work(music_service, song)

    try:
        made = music_service.make_song(prompt, song.length_ms, instrumental=song.instrumental)
    except MusicError as error:
        next_prompt = end_music_with_error(song.id, work_id, error)

        return make_music(music_service, song, next_prompt)

    real_length_ms = find_length_ms(made.audio, music_service.kilobits_per_second)

    return save_result(song.id, work_id, made, real_length_ms), made.audio


def save_audio(file_name: str, audio: bytes) -> None:
    last_time = monotonic() + LAST_SECOND_TO_SAVE_AGAIN

    for seconds in SECONDS_BETWEEN_SAVES:
        try:
            return save_file(file_name, audio, FileType.MP3)
        except StorageUnavailable:
            if monotonic() + seconds > last_time:
                raise

        sleep(seconds)

    return save_file(file_name, audio, FileType.MP3)


def end_song(song_id: int, audio: bytes | None) -> None:
    with open_song(song_id) as (_, song):
        check_in_work(song)

        is_good = (
            audio is not None
            and song.real_length_ms is not None
            and is_good_audio(audio, song.real_length_ms, song.length_ms)
        )

        change_state(song, SongState.READY if is_good else SongState.NEEDS_REVIEW)


def delete_audio_of_canceled_song(song_id: int) -> None:
    with Session(engine) as session:
        song = session.get_one(Song, song_id)

    if song.state is SongState.CANCELED and song.file_name:
        delete_file(song.file_name)

        with open_song(song_id) as (_, saved):
            saved.file_name = None


def connect[Service](connect_service: Connect[Service], song: Song) -> Service:
    try:
        with Session(engine) as session:
            return connect_service(session)
    except ServiceNotReady:
        fail_without_music(song.id, FailureReason.UNAVAILABLE)


def make_audio(
    connect_language_model: Connect[LanguageModel],
    connect_music_service: Connect[MusicService],
    song: Song,
) -> bytes:
    music_service = connect(connect_music_service, song)
    prompt = song.prompt

    if not prompt:
        language_model = connect(connect_language_model, song)

        check_budget(music_service, song)

        prompt = make_prompt(language_model, song)

    file_name, audio = make_music(music_service, song, prompt)

    save_audio(file_name, audio)

    return audio


def make_song(
    connect_language_model: Connect[LanguageModel],
    connect_music_service: Connect[MusicService],
    song_id: int,
) -> None:
    with lock_song(song_id) as is_locked:
        if not is_locked:
            return

        try:
            song = take_song(song_id)

            if song.file_name:
                audio = read_file(song.file_name)
            else:
                audio = make_audio(connect_language_model, connect_music_service, song)

            end_song(song_id, audio)
        except SongNotInWork:
            delete_audio_of_canceled_song(song_id)
