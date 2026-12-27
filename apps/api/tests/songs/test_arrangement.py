from app.clients.music.service import LONGEST_PROMPT
from app.songs.arrangement import read_music, write_music_prompt
from app.songs.checks import find_faults
from app.songs.schemas import Arrangement, SongIdea
from tests.songs.samples import ARRANGEMENT, LISTENER, PROMPT, make_idea
from tests.songs.test_planning import make_request


def test_an_arrangement_becomes_a_text_for_the_music_service() -> None:
    assert write_music_prompt(Arrangement.model_validate(ARRANGEMENT)) == PROMPT


def test_a_song_with_a_voice_describes_the_voice_and_does_not_leave_it_out() -> None:
    idea = SongIdea.model_validate(make_idea(voice="a low Turkish voice, almost spoken."))
    prompt = write_music_prompt(idea.arrangement)

    assert "\nVoice: a low Turkish voice, almost spoken.\n" in prompt
    assert "Instrumental" not in prompt
    assert prompt.endswith("Leave out: drum kit, synths, strings.")


def test_nothing_is_left_out_two_times() -> None:
    idea = SongIdea.model_validate(make_idea(avoid=["choir", "synths", "drum kit"]))

    assert write_music_prompt(idea.arrangement).endswith(
        "Leave out: vocals, choir, humming, synths, drum kit."
    )


def test_one_instrument_can_play_alone() -> None:
    idea = SongIdea.model_validate(make_idea(support=[]))
    prompt = write_music_prompt(idea.arrangement)

    assert "\nNo other instrument plays.\n" in prompt
    assert "With:" not in prompt
    assert list(find_faults(idea, make_request(wish="only guitar"))) == []


def test_the_words_for_a_person_and_the_text_for_the_music_stay_apart() -> None:
    music = read_music(SongIdea.model_validate(make_idea()))

    assert music["description"] == LISTENER["description"]
    assert str(LISTENER["title"]) not in music["prompt"]
    assert str(LISTENER["description"]) not in music["prompt"]
    assert str(ARRANGEMENT["harmony"]) not in music["description"]


def test_a_text_that_is_too_long_for_the_music_service_is_a_fault() -> None:
    longest = "a" * 240
    idea = SongIdea.model_validate(make_idea(mood=longest, sound=longest, course=[longest] * 8))
    longer = SongIdea.model_validate(
        make_idea(
            mood=longest,
            rhythm=longest,
            harmony=longest,
            sound=longest,
            support=[{"instrument": "oud", "playing": longest}] * 4,
            course=[longest] * 8,
        )
    )
    request = make_request(wish="a long song", sections=8)

    assert len(write_music_prompt(idea.arrangement)) <= LONGEST_PROMPT
    assert list(find_faults(idea, request)) == []
    assert len(write_music_prompt(longer.arrangement)) > LONGEST_PROMPT
    assert list(find_faults(longer, request)) == [
        "the arrangement is too long, write shorter texts"
    ]
