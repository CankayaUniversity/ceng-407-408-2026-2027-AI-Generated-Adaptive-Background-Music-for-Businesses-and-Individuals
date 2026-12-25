import type { Schema } from '@/lib/api/schema-type'
import { findDay } from '@/lib/days'

type SavedMood = Schema<'SavedMood'>

export function findMoodsOfDay(moods: readonly SavedMood[], latest: SavedMood): SavedMood[] {
  const day = findDay(latest.created_at)

  return moods
    .filter(({ created_at }) => findDay(created_at) === day)
    .toSorted((one, other) => Date.parse(one.created_at) - Date.parse(other.created_at))
}
