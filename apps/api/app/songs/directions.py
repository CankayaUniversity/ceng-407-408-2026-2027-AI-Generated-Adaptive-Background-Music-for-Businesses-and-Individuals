from secrets import SystemRandom

from app.songs.schemas import Direction

CHOICES = {
    "start": (
        "the lead instrument alone",
        "the rhythm alone",
        "the bass alone",
        "the chords alone",
        "all players together, quietly",
    ),
    "turn": (
        "another instrument plays it",
        "the harmony under it changes",
        "the rhythm under it changes",
        "it is shorter, with new rests",
        "it moves to another register",
    ),
    "end": (
        "the lead instrument alone with its last phrase",
        "the rhythm alone, thinner with each bar",
        "the bass alone",
        "one long chord that fades",
        "all players together on a quiet last note",
    ),
    "title": (
        "Which object here would one miss?",
        "What moves here, and how does it move?",
        "Which street, shore, garden or hill far from here comes to mind?",
        "At which exact hour, or on which kind of day, does it play?",
        "What does one person say to another here?",
    ),
    "view": (
        "What changes in the mood of a guest?",
        "What happens here in one short moment?",
        "What does the main instrument do?",
        "What does the light in the room do?",
        "What do the people here do?",
    ),
}

DICE = SystemRandom()


def draw_directions(songs: int) -> list[Direction]:
    drawn = {name: DICE.sample(choices, songs) for name, choices in CHOICES.items()}

    return [
        Direction.model_validate({name: choices[number] for name, choices in drawn.items()})
        for number in range(songs)
    ]
