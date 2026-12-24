ID3_HEADER_LENGTH = 10
FRAME_HEADER_LENGTH = 4
FRAME_START = 0xFF
FRAME_SYNC_AND_LAYER = 0xE6
MPEG_LAYER_3 = 0xE2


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
