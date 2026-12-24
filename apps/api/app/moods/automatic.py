from dataclasses import dataclass

from app.moods.schemas import Activity

RESULTS_FOR_A_CHANGE = 3


@dataclass(frozen=True)
class RoomActivity:
    level: Activity
    new_results: tuple[Activity, ...] = ()


def add_result(room: RoomActivity, result: Activity) -> RoomActivity:
    if result == room.level:
        return RoomActivity(room.level)

    earlier = room.new_results if result in room.new_results else ()
    new_results = (*earlier, result)

    if len(new_results) == RESULTS_FOR_A_CHANGE:
        return RoomActivity(result)

    return RoomActivity(room.level, new_results)
