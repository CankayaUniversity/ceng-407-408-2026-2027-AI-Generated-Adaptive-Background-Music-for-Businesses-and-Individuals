"""Short synthesized loops for the sample tracks, so the player has something to play.

They are clearly not generated music: real songs come from ElevenLabs. Chords follow the mood
(major or minor, slower or faster) so the sample library does not all sound the same.
"""

import io
import math
import struct
import wave

RATE = 11025
SECONDS = 24
_MAJOR = [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]]
_MINOR = [[0, 3, 7], [5, 8, 12], [3, 7, 10], [0, 3, 7]]


def tone(seed: str, valence: float, energy: float) -> bytes:
    """A soft chord loop as WAV bytes; the same arguments always give the same sound."""
    base = 196.0 * 2 ** ((sum(seed.encode()) % 7) / 12)
    chords = _MAJOR if valence >= 0 else _MINOR
    beat = 0.9 - 0.4 * max(-1.0, min(1.0, energy))
    frames = bytearray()
    for i in range(RATE * SECONDS):
        t = i / RATE
        chord = chords[int(t / (beat * 4)) % len(chords)]
        swell = 0.5 - 0.5 * math.cos(2 * math.pi * (t % beat) / beat)
        value = sum(math.sin(2 * math.pi * base * 2 ** (n / 12) * t) for n in chord) / 3
        fade = min(1.0, t / 1.5, (SECONDS - t) / 1.5)
        frames += struct.pack("<h", int(5000 * value * (0.55 + 0.45 * swell) * fade))
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(bytes(frames))
    return buffer.getvalue()
