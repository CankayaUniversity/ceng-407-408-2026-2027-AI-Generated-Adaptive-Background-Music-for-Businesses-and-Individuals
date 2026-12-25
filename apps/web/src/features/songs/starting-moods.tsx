import { ClockIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { Menu } from '@/components/menu'
import { isSameMood, type Mood, type RoomMood } from '@/lib/mood'

import { StartButton } from './start-button'
import styles from './starting-moods.module.css'
import { startingPoints } from './starting-points'
import { startFromRoom, type Start } from './wishes'

type StartingMoodsProps = {
  mood: Mood
  rooms: readonly RoomMood[] | undefined
  onChoose: (start: Start) => void
}

function findDifferentRooms(rooms: readonly RoomMood[]): RoomMood[] {
  return [...new Map(rooms.map((room) => [room.summary, room])).values()]
}

export function StartingMoods({ mood, rooms, onChoose }: StartingMoodsProps) {
  const text = useTranslations()
  const [current, ...others] = rooms ?? []
  const earlier = findDifferentRooms(others)

  return (
    <div className={styles.moods}>
      {current || !rooms ? (
        <StartButton
          label={text('create.current')}
          Icon={SparklesIcon}
          isChosen={current !== undefined && isSameMood(mood, current)}
          isDisabled={!current}
          onChoose={() => current && onChoose(startFromRoom(current))}
        />
      ) : (
        <ButtonLink href="/mood">
          <SparklesIcon aria-hidden="true" />

          {text('shared.analyzeMood')}
        </ButtonLink>
      )}

      {startingPoints.map(({ name, Icon, mood: point }) => (
        <StartButton
          key={name}
          label={text(`create.startingPoints.${name}`)}
          Icon={Icon}
          isChosen={isSameMood(mood, point)}
          onChoose={() => onChoose({ mood: point, room: null })}
        />
      ))}

      {earlier.length > 0 && (
        <Menu
          label={text('mood.earlier.title')}
          trigger={
            <Button look="quiet">
              <ClockIcon aria-hidden="true" />

              {text('mood.earlier.title')}
            </Button>
          }
          entries={earlier.map((room) => ({
            label: room.summary,
            onSelect: () => onChoose(startFromRoom(room)),
          }))}
        />
      )}
    </div>
  )
}
