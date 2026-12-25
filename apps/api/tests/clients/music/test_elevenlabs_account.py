import httpx2
import pytest

from app.clients.music.elevenlabs import ElevenLabsMusicService
from app.clients.music.service import (
    MusicAccount,
    MusicError,
    ResultUnknown,
    ServiceBusy,
    ServiceRefused,
    ServiceUnreachable,
)

KEY = "secret-key-of-the-service"


def read_account(answer: httpx2.Response | httpx2.TransportError) -> MusicAccount:
    def send(request: httpx2.Request) -> httpx2.Response:
        assert request.method == "GET"
        assert request.url == "https://api.elevenlabs.io/v1/user/subscription"
        assert request.headers["xi-api-key"] == KEY

        if isinstance(answer, httpx2.TransportError):
            raise answer

        return answer

    client = httpx2.Client(transport=httpx2.MockTransport(send))

    return ElevenLabsMusicService(KEY, "model-1", http_client=client).read_account()


@pytest.mark.parametrize(
    ("tier", "status", "can_make_songs"),
    [
        ("creator", "active", True),
        ("starter", "trialing", True),
        ("free", "free", False),
        ("pro", "past_due", False),
    ],
)
def test_only_a_paid_plan_can_make_songs(tier: str, status: str, can_make_songs: bool) -> None:
    account = read_account(httpx2.Response(200, json={"tier": tier, "status": status}))

    assert account == MusicAccount(plan=f"{tier}, {status}", can_make_songs=can_make_songs)


@pytest.mark.parametrize(
    ("answer", "error"),
    [
        (httpx2.Response(401, json={"detail": {"message": KEY}}), ServiceRefused),
        (httpx2.Response(403, json={"detail": KEY}), ServiceRefused),
        (httpx2.Response(429, text=KEY), ServiceBusy),
        (httpx2.Response(500, text=KEY), ResultUnknown),
        (httpx2.Response(200, text=KEY), ResultUnknown),
        (httpx2.ConnectError(KEY), ServiceUnreachable),
        (httpx2.ReadTimeout(KEY), ServiceUnreachable),
    ],
)
def test_a_failure_never_shows_the_key(
    answer: httpx2.Response | httpx2.TransportError, error: type[MusicError]
) -> None:
    with pytest.raises(error) as caught:
        read_account(answer)

    assert KEY not in repr(caught.value)
