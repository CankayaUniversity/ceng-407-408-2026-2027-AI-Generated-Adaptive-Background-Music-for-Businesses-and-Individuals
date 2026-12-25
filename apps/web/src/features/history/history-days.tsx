import { useFormatter, useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { SongList } from '@/components/song-list/song-list'
import type { Schema } from '@/lib/api/schema-type'
import { findNoon } from '@/lib/days'
import { useTimeTexts } from '@/lib/use-time-texts'

import { groupByDay, nameDay, type Day } from './days'
import styles from './history-view.module.css'

type Play = Schema<'Play'>

function HistoryDay({ day: { day, plays } }: { day: Day<Play> }) {
  const text = useTranslations('history')
  const format = useFormatter()
  const { writeTime } = useTimeTexts()
  const now = new Date()
  const name = nameDay(day, now)
  const noon = findNoon(day)
  const isThisYear = noon.getFullYear() === now.getFullYear()

  const date = format.dateTime(noon, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  })

  const times = plays.map((play) => writeTime(play.played_at))

  return (
    <Card title={name === 'other' ? date : text(name)}>
      <SongList
        songs={plays.map(({ song }) => song)}
        findDetails={(song, place) => `${times[place]} · ${song.maker.name}`}
      />
    </Card>
  )
}

export function HistoryDays({ plays }: { plays: Play[] }) {
  return (
    <div className={styles.days}>
      {groupByDay(plays).map((day) => (
        <HistoryDay key={day.day} day={day} />
      ))}
    </div>
  )
}
