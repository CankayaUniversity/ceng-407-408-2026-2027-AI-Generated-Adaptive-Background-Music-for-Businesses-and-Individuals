import { ClockIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Menu } from '@/components/menu'
import type { RoomMood } from '@/lib/mood'

type EarlierRoomsProps = {
  rooms: readonly RoomMood[]
  onChoose: (room: RoomMood) => void
}

function findDifferentRooms(rooms: readonly RoomMood[]): RoomMood[] {
  return [...new Map(rooms.map((room) => [room.summary, room])).values()]
}

export function EarlierRooms({ rooms, onChoose }: EarlierRoomsProps) {
  const text = useTranslations('mood.earlier')
  const different = findDifferentRooms(rooms)

  if (different.length < 2) {
    return null
  }

  return (
    <Menu
      label={text('title')}
      trigger={
        <Button>
          <ClockIcon aria-hidden="true" />

          {text('title')}
        </Button>
      }
      entries={different.map((room) => ({
        label: room.summary,
        onSelect: () => onChoose(room),
      }))}
    />
  )
}
