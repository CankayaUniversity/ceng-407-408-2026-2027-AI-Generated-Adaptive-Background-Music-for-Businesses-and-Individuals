from collections.abc import Iterable
from dataclasses import dataclass
from enum import StrEnum

from app.songs.schemas import Genre


class StyleKind(StrEnum):
    GENRE = "genre"
    ARTIST = "artist"


@dataclass(frozen=True)
class Sound:
    genre: Genre
    words: str


@dataclass(frozen=True)
class Artist(Sound):
    name: str


GENRES = {
    Genre.ACOUSTIC: "acoustic pop, 75 to 100 BPM, fingerpicked guitar, soft percussion",
    Genre.AMBIENT: "ambient, 60 to 75 BPM, slow synth pads, bowed guitar, no drums",
    Genre.ANATOLIAN: "Anatolian folk rock, 85 to 110 BPM, bağlama, ney, darbuka, warm organ",
    Genre.BOSSA_NOVA: "bossa nova, 105 to 125 BPM, nylon guitar, flute, soft shaker",
    Genre.CLASSICAL: "chamber music, 60 to 90 BPM, string quartet, felt piano, oboe",
    Genre.ELECTRONIC: "melodic electronica, 100 to 122 BPM, analog arpeggios, plucked synths",
    Genre.FOLK: "folk, 75 to 105 BPM, acoustic guitar, mandolin, cello, brushed snare",
    Genre.FUNK: "funk, 98 to 115 BPM, slap bass, wah guitar, horn section, tight drums",
    Genre.HIP_HOP: "instrumental hip-hop, 82 to 96 BPM, dusty drum loops, round sub bass",
    Genre.HOUSE: "deep house, 118 to 124 BPM, soft organ stabs, offbeat hi-hats, synth bass",
    Genre.INDIE: "indie pop, 100 to 118 BPM, chiming electric guitar, live drums",
    Genre.JAZZ: "small jazz combo, 70 to 130 BPM, piano, tenor saxophone, walking bass",
    Genre.LOFI: "lo-fi beats, 70 to 88 BPM, vibraphone, electric piano, tape hiss",
    Genre.POP: "bright pop, 98 to 120 BPM, clean guitars, warm synths, steady drums",
    Genre.ROCK: "soft rock, 95 to 125 BPM, electric guitars, bass guitar, live drums",
    Genre.SOUL: "classic soul, 72 to 100 BPM, Hammond organ, electric piano, horns",
}

ARTISTS = {
    "tarkan": Artist(
        name="Tarkan",
        genre=Genre.POP,
        words="Turkish dance pop, 100 to 115 BPM, darbuka, synth strings, late 1990s, male voice",
    ),
    "sezen_aksu": Artist(
        name="Sezen Aksu",
        genre=Genre.POP,
        words="Turkish pop ballad, 68 to 92 BPM, piano, strings, clarinet, 1980s and 1990s,"
        " tender female voice",
    ),
    "ajda_pekkan": Artist(
        name="Ajda Pekkan",
        genre=Genre.FUNK,
        words="Turkish disco pop, 112 to 124 BPM, string section, brass, disco bass, 1970s,"
        " bright female voice",
    ),
    "sertab_erener": Artist(
        name="Sertab Erener",
        genre=Genre.POP,
        words="Turkish pop with folk percussion, 92 to 108 BPM, frame drum, kanun, wide synths,"
        " early 2000s, high and clear female voice",
    ),
    "kenan_dogulu": Artist(
        name="Kenan Doğulu",
        genre=Genre.FUNK,
        words="Turkish funk pop, 104 to 118 BPM, slap bass, brass, electric piano, 2000s,"
        " smooth male voice",
    ),
    "mabel_matiz": Artist(
        name="Mabel Matiz",
        genre=Genre.INDIE,
        words="Anatolian indie pop, 84 to 104 BPM, bağlama, analog synths, soft drums, 2010s,"
        " warm male voice",
    ),
    "hadise": Artist(
        name="Hadise",
        genre=Genre.POP,
        words="Turkish dance pop with an R&B groove, 100 to 126 BPM, darbuka, synth bass,"
        " late 2000s, strong female voice",
    ),
    "murat_boz": Artist(
        name="Murat Boz",
        genre=Genre.POP,
        words="Turkish pop with an R&B groove, 88 to 108 BPM, electric guitar, soft synths,"
        " 2010s, gentle male voice",
    ),
    "edis": Artist(
        name="Edis",
        genre=Genre.ELECTRONIC,
        words="modern Turkish electro pop, 98 to 118 BPM, deep synth bass, electronic drums,"
        " late 2010s, breathy male voice",
    ),
    "simge": Artist(
        name="Simge",
        genre=Genre.POP,
        words="sunny Turkish summer pop, 100 to 114 BPM, plucked synths, handclaps, darbuka,"
        " late 2010s, light female voice",
    ),
    "zeynep_bastik": Artist(
        name="Zeynep Bast\N{LATIN SMALL LETTER DOTLESS I}k",
        genre=Genre.ACOUSTIC,
        words="acoustic Turkish pop, 78 to 98 BPM, nylon guitar, light percussion, 2020s,"
        " soft female voice",
    ),
    "melike_sahin": Artist(
        name="Melike Şahin",
        genre=Genre.SOUL,
        words="Turkish retro soul pop, 78 to 98 BPM, strings, electric organ, vintage drums,"
        " 2020s, deep female voice",
    ),
}

SOUNDS: dict[str, Sound] = {
    **{genre.value: Sound(genre, words) for genre, words in GENRES.items()},
    **ARTISTS,
}


def find_style_words(slugs: Iterable[str]) -> list[str]:
    return [SOUNDS[slug].words for slug in slugs]


def find_genres(slugs: Iterable[str]) -> list[Genre]:
    return list(dict.fromkeys(SOUNDS[slug].genre for slug in slugs))
