"""Generate one track with ElevenLabs Music and return the MP3 bytes.

compose() sends a text prompt to POST /v1/music
(https://elevenlabs.io/docs/api-reference/music/compose). The key and model come from
apps/demo/.env (ELEVENLABS_API_KEY, ELEVENLABS_MODEL_ID). Saving the file and keeping the last 5
tracks belong to store.py, not here.
"""

import httpx

from demo.config import require

COMPOSE_URL = "https://api.elevenlabs.io/v1/music"

# Ask for MP3 explicitly instead of "auto", so the bytes are always MP3 whatever the model.
OUTPUT_FORMAT = "mp3_44100_128"

# A long track takes minutes to generate; httpx's default of 5 s would cut it off.
TIMEOUT_SECONDS = 600

# music_length_ms range from the compose reference.
MIN_LENGTH_MS = 3_000
MAX_LENGTH_MS = 600_000


class MusicGenerationError(Exception):
    """The track could not be generated. The message is safe to show; it never contains the key."""


def _prompt_suggestion(response: httpx.Response) -> str | None:
    """The suggested prompt of a ``bad_prompt`` error, or None for any other error.

    The shape follows the ElevenLabs music quickstart:
    ``{"detail": {"status": "bad_prompt", "data": {"prompt_suggestion": "..."}}}``.
    """
    try:
        detail = response.json().get("detail")
    except (ValueError, AttributeError):
        return None
    if not isinstance(detail, dict) or detail.get("status") != "bad_prompt":
        return None
    data = detail.get("data")
    suggestion = data.get("prompt_suggestion") if isinstance(data, dict) else None
    return suggestion.strip() if isinstance(suggestion, str) and suggestion.strip() else None


def _describe(response: httpx.Response) -> str:
    """A short, key-free description of a failed response."""
    if response.status_code in (401, 403):
        return "ElevenLabs rejected ELEVENLABS_API_KEY; check apps/demo/.env"
    if response.status_code == 429:
        return "ElevenLabs is rate limiting or out of credit; try again later"
    try:
        detail = response.json().get("detail")
    except (ValueError, AttributeError):
        detail = None
    if isinstance(detail, dict):
        reason = detail.get("message") or detail.get("status")
    elif isinstance(detail, list):  # 422 validation errors: [{loc, msg, type}, ...]
        reason = "; ".join(str(item.get("msg")) for item in detail if isinstance(item, dict))
    else:
        reason = detail
    text = f"ElevenLabs music request failed (HTTP {response.status_code})"
    return f"{text}: {reason}" if reason else text


async def _post(client: httpx.AsyncClient, body: dict) -> httpx.Response:
    try:
        return await client.post(COMPOSE_URL, params={"output_format": OUTPUT_FORMAT}, json=body)
    except httpx.TimeoutException as exc:
        raise MusicGenerationError(
            f"ElevenLabs did not finish within {TIMEOUT_SECONDS} s; try a shorter track"
        ) from exc
    except httpx.HTTPError as exc:
        raise MusicGenerationError("Could not reach ElevenLabs; check the network") from exc


async def compose(prompt: str, length_ms: int, *, instrumental: bool = True) -> bytes:
    """Generate a track from ``prompt`` that lasts ``length_ms`` and return it as MP3 bytes.

    If ElevenLabs rejects the prompt as ``bad_prompt`` and suggests another one, the request is
    sent once more with the suggestion. Any failure, including a second rejection, raises
    MusicGenerationError. A missing ELEVENLABS_API_KEY or ELEVENLABS_MODEL_ID raises
    config.require()'s HTTP 503.
    """
    if not MIN_LENGTH_MS <= length_ms <= MAX_LENGTH_MS:
        raise MusicGenerationError(
            f"length_ms must be between {MIN_LENGTH_MS} and {MAX_LENGTH_MS}, got {length_ms}"
        )
    headers = {"xi-api-key": require("ELEVENLABS_API_KEY")}
    body = {
        "prompt": prompt,
        "music_length_ms": length_ms,
        "model_id": require("ELEVENLABS_MODEL_ID"),
        "force_instrumental": instrumental,
    }

    async with httpx.AsyncClient(headers=headers, timeout=TIMEOUT_SECONDS) as client:
        response = await _post(client, body)
        if response.is_success:
            return response.content

        suggestion = _prompt_suggestion(response)
        if suggestion is None:
            raise MusicGenerationError(_describe(response))

        response = await _post(client, body | {"prompt": suggestion})
        if response.is_success:
            return response.content
        raise MusicGenerationError(
            "ElevenLabs rejected the prompt and its own suggested prompt: " + _describe(response)
        )
