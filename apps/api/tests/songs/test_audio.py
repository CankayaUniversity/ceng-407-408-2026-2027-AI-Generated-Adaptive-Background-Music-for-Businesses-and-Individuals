import pytest

from app.songs.audio import find_first_frame, find_length_ms, is_good_audio, is_mp3, replace_tag

FRAME = b"\xff\xfb\x90\x64"
TAG = b"ID3\x04\x00\x00\x00\x00\x01\x02" + bytes(130)


def test_the_length_comes_from_the_size() -> None:
    assert find_length_ms(bytes(960_000), 128) == 60_000


@pytest.mark.parametrize("audio", [FRAME, TAG + FRAME, b"\xff\xf3\x90\x64"])
def test_an_mp3_is_found(audio: bytes) -> None:
    assert is_mp3(audio)


@pytest.mark.parametrize(
    "audio",
    [
        b"",
        b"\xff",
        b"RIFF\x00\x00\x00\x00WAVE",
        b"ID3",
        TAG,
        TAG + b"RIFF",
        b"\xff\xf1\x50\x80",
        b'{"detail": "text"}',
    ],
)
def test_other_content_is_not_an_mp3(audio: bytes) -> None:
    assert not is_mp3(audio)


@pytest.mark.parametrize(("real_length_ms", "is_good"), [(29_999, False), (30_000, True)])
def test_half_of_the_wanted_length_is_enough(real_length_ms: int, is_good: bool) -> None:
    assert is_good_audio(FRAME, real_length_ms, 60_000) is is_good


def read_frames(tagged: bytes) -> dict[bytes, bytes]:
    frames = {}
    rest = tagged[10 : find_first_frame(tagged)]

    while rest:
        end = 10 + int.from_bytes(rest[4:8])
        frames[rest[:4]] = rest[10:end]
        rest = rest[end:]

    return frames


@pytest.mark.parametrize("audio", [FRAME, TAG + FRAME])
def test_a_new_tag_replaces_the_old_one(audio: bytes) -> None:
    tagged = replace_tag(audio, "Gece \N{SNOWMAN}", "Kule Kahve", "Made by AI. " * 50)
    frames = read_frames(tagged)

    assert is_mp3(tagged)
    assert tagged[find_first_frame(tagged) :] == FRAME
    assert frames.keys() == {b"TIT2", b"TPE1", b"COMM"}
    assert frames[b"TIT2"][1:].decode("utf-16") == "Gece \N{SNOWMAN}"
    assert frames[b"TPE1"][1:].decode("utf-16") == "Kule Kahve"
    assert frames[b"COMM"][:8] == b"\x01und\xff\xfe\x00\x00"
    assert frames[b"COMM"][8:].decode("utf-16") == "Made by AI. " * 50
