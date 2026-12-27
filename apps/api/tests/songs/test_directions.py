from app.songs.directions import CHOICES, draw_directions


def test_five_songs_start_turn_and_end_in_five_ways() -> None:
    directions = [direction.model_dump() for direction in draw_directions(5)]

    for name, choices in CHOICES.items():
        assert {direction[name] for direction in directions} == set(choices)


def test_one_song_gets_another_direction_each_time() -> None:
    starts = {draw_directions(1)[0].start for _ in range(60)}

    assert len(starts) > 1
