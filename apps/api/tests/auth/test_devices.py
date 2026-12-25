import pytest

from app.auth.devices import find_browser, find_system

WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)"
ANDROID = "Mozilla/5.0 (Linux; Android 16; SM-S921B)"
CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0"


@pytest.mark.parametrize(
    ("user_agent", "browser", "system"),
    [
        (f"{WINDOWS} {CHROME} Safari/537.36", "Chrome", "Windows"),
        (f"{WINDOWS} {CHROME} Safari/537.36 Edg/148.0.0.0", "Edge", "Windows"),
        (f"{WINDOWS} {CHROME} Safari/537.36 OPR/130.0.0.0", "Opera", "Windows"),
        (f"{MAC} AppleWebKit/605.1.15 Version/19.0 Safari/605.1.15", "Safari", "macOS"),
        (f"{IPHONE} AppleWebKit/605.1.15 CriOS/148.0 Mobile Safari/604.1", "Chrome", "iOS"),
        (f"{IPHONE} AppleWebKit/605.1.15 Version/19.0 Mobile Safari/604.1", "Safari", "iOS"),
        (f"{ANDROID} {CHROME} Mobile Safari/537.36", "Chrome", "Android"),
        (f"{ANDROID} SamsungBrowser/29.0 {CHROME} Safari/537.36", "Samsung Internet", "Android"),
        (
            "Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0",
            "Firefox",
            "Linux",
        ),
        ("curl/8.18", None, None),
        ("", None, None),
    ],
)
def test_the_names_come_from_the_user_agent(
    user_agent: str, browser: str | None, system: str | None
) -> None:
    assert (find_browser(user_agent), find_system(user_agent)) == (browser, system)
