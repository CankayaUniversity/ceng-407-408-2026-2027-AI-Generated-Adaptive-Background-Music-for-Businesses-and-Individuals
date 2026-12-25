from app.songs.schemas import Genre

RELATED_GENRES = [
    {Genre.ACOUSTIC, Genre.FOLK},
    {Genre.ACOUSTIC, Genre.INDIE},
    {Genre.ACOUSTIC, Genre.BOSSA_NOVA},
    {Genre.ACOUSTIC, Genre.CLASSICAL},
    {Genre.AMBIENT, Genre.CLASSICAL},
    {Genre.AMBIENT, Genre.ELECTRONIC},
    {Genre.AMBIENT, Genre.LOFI},
    {Genre.ANATOLIAN, Genre.FOLK},
    {Genre.ANATOLIAN, Genre.ROCK},
    {Genre.BOSSA_NOVA, Genre.JAZZ},
    {Genre.CLASSICAL, Genre.JAZZ},
    {Genre.ELECTRONIC, Genre.HOUSE},
    {Genre.ELECTRONIC, Genre.POP},
    {Genre.FOLK, Genre.INDIE},
    {Genre.FUNK, Genre.HOUSE},
    {Genre.FUNK, Genre.SOUL},
    {Genre.HIP_HOP, Genre.LOFI},
    {Genre.HIP_HOP, Genre.SOUL},
    {Genre.INDIE, Genre.POP},
    {Genre.INDIE, Genre.ROCK},
    {Genre.JAZZ, Genre.LOFI},
    {Genre.JAZZ, Genre.SOUL},
]


def find_related_genres(genre: Genre | None) -> list[Genre]:
    return [other for pair in RELATED_GENRES if genre in pair for other in pair if other != genre]
