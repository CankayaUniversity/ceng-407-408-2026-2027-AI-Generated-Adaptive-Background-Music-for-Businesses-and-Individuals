ID3_HEADER_LENGTH = 10
FRAME_HEADER_LENGTH = 4
FRAME_START = 0xFF
FRAME_SYNC_AND_LAYER = 0xE6
MPEG_LAYER_3 = 0xE2

NO_FLAGS = bytes(2)
VERSION_3 = b"\x03\x00"
WITH_BYTE_ORDER = b"\x01"
LANGUAGE_IS_UNKNOWN = b"und"


def find_length_ms(audio: bytes, kilobits_per_second: int) -> int:
    return len(audio) * 8 // kilobits_per_second


def find_first_frame(audio: bytes) -> int:
    if not audio.startswith(b"ID3"):
        return 0

    tag_length = 0

    for seven_bits in audio[6:ID3_HEADER_LENGTH]:
        tag_length = tag_length << 7 | seven_bits

    return ID3_HEADER_LENGTH + tag_length


def is_mp3(audio: bytes) -> bool:
    start = find_first_frame(audio)

    header = audio[start : start + FRAME_HEADER_LENGTH]

    return (
        len(header) == FRAME_HEADER_LENGTH
        and header[0] == FRAME_START
        and header[1] & FRAME_SYNC_AND_LAYER == MPEG_LAYER_3
    )


def is_good_audio(audio: bytes, real_length_ms: int, wanted_length_ms: int) -> bool:
    return is_mp3(audio) and real_length_ms * 2 >= wanted_length_ms


def make_text(text: str) -> bytes:
    return text.encode("utf-16")


def make_frame(name: bytes, content: bytes) -> bytes:
    return name + len(content).to_bytes(FRAME_HEADER_LENGTH) + NO_FLAGS + content


def make_tag_length(length: int) -> bytes:
    return bytes(length >> bits & 0x7F for bits in (21, 14, 7, 0))


def replace_tag(audio: bytes, title: str, maker: str, note: str) -> bytes:
    comment = WITH_BYTE_ORDER + LANGUAGE_IS_UNKNOWN + make_text("\0") + make_text(note)

    frames = (
        make_frame(b"TIT2", WITH_BYTE_ORDER + make_text(title))
        + make_frame(b"TPE1", WITH_BYTE_ORDER + make_text(maker))
        + make_frame(b"COMM", comment)
    )

    tag = b"ID3" + VERSION_3 + bytes(1) + make_tag_length(len(frames)) + frames

    return tag + audio[find_first_frame(audio) :]
