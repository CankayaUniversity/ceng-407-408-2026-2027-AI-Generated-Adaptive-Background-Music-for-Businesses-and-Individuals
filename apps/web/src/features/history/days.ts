import { findDay, findDayBefore } from '@/lib/days'

type Played = { played_at: string }

export type Day<Play> = {
  day: string
  plays: Play[]
}

export type DayName = 'other' | 'today' | 'yesterday'

export function groupByDay<Play extends Played>(plays: readonly Play[]): Day<Play>[] {
  const days = Map.groupBy(plays, (play) => findDay(play.played_at))

  return Array.from(days, ([day, playsOfDay]) => ({ day, plays: playsOfDay }))
}

export function nameDay(day: string, now: Date): DayName {
  const today = findDay(now)

  if (day === today) {
    return 'today'
  }

  return day === findDayBefore(today) ? 'yesterday' : 'other'
}
