from decimal import Decimal
from http import HTTPStatus
from typing import Literal

import httpx2
from pydantic import BaseModel, ValidationError

from app.clients.keys import is_usable_key
from app.clients.music.service import (
    MadeSong,
    MusicAccount,
    MusicError,
    PromptRefused,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
    WrongKey,
    WrongLength,
)

ADDRESS = "https://api.elevenlabs.io/v1/music/detailed"
ACCOUNT_ADDRESS = "https://api.elevenlabs.io/v1/user/subscription"
KILOBITS_PER_SECOND = 128
OUTPUT_FORMAT = f"mp3_44100_{KILOBITS_PER_SECOND}"
DOLLARS_PER_MINUTE = Decimal("0.15")
MS_PER_MINUTE = 60_000
SHORTEST_SONG_MS = 3_000
LONGEST_SONG_MS = 600_000
TIMEOUT = httpx2.Timeout(540, connect=10)
ACCOUNT_TIMEOUT = httpx2.Timeout(10)
PAID_STATUSES = {"active", "trialing"}


class PromptAdvice(BaseModel):
    prompt_suggestion: str | None = None


class BadPrompt(BaseModel):
    status: Literal["bad_prompt"]
    data: PromptAdvice | None = None


class BadPromptAnswer(BaseModel):
    detail: BadPrompt


class Subscription(BaseModel):
    tier: str
    status: str


def read_bad_prompt(response: httpx2.Response) -> BadPrompt | None:
    try:
        return BadPromptAnswer.model_validate_json(response.content).detail
    except ValidationError:
        return None


def read_error(response: httpx2.Response) -> MusicError:
    if not response.is_client_error:
        return ResultUnknown()

    bad_prompt = read_bad_prompt(response)

    if bad_prompt:
        return PromptRefused(bad_prompt.data.prompt_suggestion if bad_prompt.data else None)

    match response.status_code:
        case HTTPStatus.TOO_MANY_REQUESTS:
            return ServiceBusy()
        case (
            HTTPStatus.BAD_REQUEST
            | HTTPStatus.UNAUTHORIZED
            | HTTPStatus.PAYMENT_REQUIRED
            | HTTPStatus.FORBIDDEN
            | HTTPStatus.NOT_FOUND
            | HTTPStatus.UNPROCESSABLE_CONTENT
        ):
            return ServiceRefused(response.status_code)
        case _:
            return ResultUnknown()


def read_audio(content: bytes) -> bytes:
    first_line = content.partition(b"\n")[0]
    boundary = first_line.removesuffix(b"\r")
    line_end = b"\r\n" if first_line.endswith(b"\r") else b"\n"

    if not boundary.startswith(b"--"):
        raise ResultUnknown

    match (line_end + content).split(line_end + boundary):
        case [b"", _, audio_part, *_]:
            audio = audio_part.partition(line_end * 2)[2]
        case _:
            raise ResultUnknown

    if not audio:
        raise ResultUnknown

    return audio


def read_song(response: httpx2.Response) -> MadeSong:
    service_id = response.headers.get("song-id")

    if not service_id:
        raise ResultUnknown

    return MadeSong(service_id=service_id, audio=read_audio(response.content))


def read_subscription(response: httpx2.Response) -> MusicAccount:
    try:
        subscription = Subscription.model_validate_json(response.content)
    except ValidationError:
        raise ResultUnknown from None

    return MusicAccount(
        plan=f"{subscription.tier}, {subscription.status}",
        can_make_songs=subscription.status in PAID_STATUSES,
    )


class ElevenLabsMusicService:
    name = "elevenlabs"
    kilobits_per_second = KILOBITS_PER_SECOND

    def __init__(self, key: str, model: str, http_client: httpx2.Client | None = None) -> None:
        if not is_usable_key(key):
            raise WrongKey

        self.key = key
        self.model = model
        self.client = http_client or httpx2.Client()

    def find_price(self, length_ms: int) -> Decimal:
        return DOLLARS_PER_MINUTE * length_ms / MS_PER_MINUTE

    def make_song(self, prompt: str, length_ms: int, *, instrumental: bool) -> MadeSong:
        if not SHORTEST_SONG_MS <= length_ms <= LONGEST_SONG_MS:
            raise WrongLength

        response = self.send(
            {
                "prompt": prompt,
                "music_length_ms": length_ms,
                "model_id": self.model,
                "force_instrumental": instrumental,
                "store_for_inpainting": True,
            }
        )

        if not response.is_success:
            raise read_error(response)

        return read_song(response)

    def send(self, body: dict[str, str | int | bool]) -> httpx2.Response:
        try:
            return self.client.post(
                ADDRESS,
                params={"output_format": OUTPUT_FORMAT},
                headers={"xi-api-key": self.key},
                json=body,
                timeout=TIMEOUT,
            )
        except httpx2.ConnectError, httpx2.ConnectTimeout, httpx2.PoolTimeout:
            raise ServiceUnreachable from None
        except httpx2.RequestError:
            raise ResultUnknown from None

    def read_account(self) -> MusicAccount:
        try:
            response = self.client.get(
                ACCOUNT_ADDRESS, headers={"xi-api-key": self.key}, timeout=ACCOUNT_TIMEOUT
            )
        except httpx2.RequestError:
            raise ServiceUnreachable from None

        if not response.is_success:
            raise read_error(response)

        return read_subscription(response)
