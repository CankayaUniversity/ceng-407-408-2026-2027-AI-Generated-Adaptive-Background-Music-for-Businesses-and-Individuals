import pytest

from app.moods.automatic import RoomActivity, add_result
from app.moods.schemas import Activity

QUIET, MODERATE, BUSY = Activity.QUIET, Activity.MODERATE, Activity.BUSY


@pytest.mark.parametrize(
    ("results", "levels"),
    [
        ([QUIET, BUSY, QUIET], [QUIET, QUIET, QUIET]),
        ([BUSY, BUSY, BUSY], [QUIET, QUIET, BUSY]),
        ([BUSY, BUSY, QUIET, BUSY, BUSY], [QUIET, QUIET, QUIET, QUIET, QUIET]),
        ([BUSY, BUSY, MODERATE, BUSY, BUSY], [QUIET, QUIET, QUIET, QUIET, QUIET]),
        ([MODERATE, BUSY, BUSY, BUSY], [QUIET, QUIET, QUIET, BUSY]),
        ([BUSY, BUSY, BUSY, QUIET, QUIET, QUIET], [QUIET, QUIET, BUSY, BUSY, BUSY, QUIET]),
    ],
)
def test_the_level_changes_after_three_equal_new_results(
    results: list[Activity], levels: list[Activity]
) -> None:
    room = RoomActivity(QUIET)
    found = []

    for result in results:
        room = add_result(room, result)
        found.append(room.level)

    assert found == levels
