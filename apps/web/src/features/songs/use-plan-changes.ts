import type { Schema } from '@/lib/api/schema-type'
import { useMe } from '@/lib/session/session-provider'

import { changePlan, useChangesOfPlan, type PlanChanges } from './plan-changes'
import { findStage } from './song-stage'
import type { ChosenSong } from './use-make-songs'

export function usePlanChanges({ id, songs }: Schema<'Plan'>) {
  const owner = useMe()?.id ?? null
  const { descriptions, removed } = useChangesOfPlan(owner, id)

  const change = (makeChange: (changes: PlanChanges) => PlanChanges) =>
    changePlan(owner, id, makeChange)

  const shown = songs
    .filter(({ number }) => !removed.includes(number))
    .map((song): ChosenSong => {
      return { song, description: descriptions[song.number] ?? song.description }
    })

  return {
    shown,
    planned: shown.filter(({ song }) => findStage(song).name === 'planned'),
    describe: (number: number, description: string) =>
      change((current) => ({
        ...current,
        descriptions: { ...current.descriptions, [number]: description },
      })),
    remove: (number: number) =>
      change((current) => ({ ...current, removed: [...current.removed, number] })),
    bringBack: (number: number) =>
      change((current) => ({
        ...current,
        removed: current.removed.filter((other) => other !== number),
      })),
  }
}
