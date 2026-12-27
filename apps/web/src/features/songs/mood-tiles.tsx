import { SparklesIcon } from '@heroicons/react/24/outline'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { isSameMood } from '@/lib/mood'

import { MoodTile } from './mood-tile'
import styles from './mood-tiles.module.css'
import { startingPoints } from './starting-points'
import type { WishesForm } from './use-wishes'
import { startFromRoom } from './wishes'

export function MoodTiles({ form: { rooms, wishes, change } }: { form: WishesForm }) {
  const text = useTranslations()
  const router = useRouter()
  const current = rooms?.[0]
  const room = wishes.room ?? current
  const hasNoRoom = rooms !== undefined && room === undefined

  function findRoomLabel() {
    if (hasNoRoom) {
      return text('shared.analyzeMood')
    }

    return room && room.summary !== current?.summary ? room.name : text('create.current')
  }

  return (
    <div className={styles.area}>
      <div className={styles.tiles}>
        <MoodTile
          label={findRoomLabel()}
          Icon={SparklesIcon}
          color="accent"
          isChosen={wishes.room !== null}
          isDisabled={!room && !hasNoRoom}
          onChoose={() => (room ? change(startFromRoom(room)) : router.push('/mood'))}
        />

        {startingPoints.map(({ name, Icon, color, mood, isPlace }) => {
          const label = text(`create.startingPoints.${name}`)

          return (
            <MoodTile
              key={name}
              label={label}
              Icon={Icon}
              color={color}
              isChosen={wishes.room === null && isSameMood(wishes.mood, mood)}
              onChoose={() => change({ mood, room: null, place: isPlace ? label : null })}
            />
          )
        })}
      </div>
    </div>
  )
}
