import { useState } from 'react'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'

import { readOwn, saveOwn, type Owner } from '@/lib/own-storage'
import { parseJson } from '@/lib/parse-json'

const storageName = 'plan changes'

export type PlanChanges = {
  plan: string
  descriptions: Readonly<Partial<Record<number, string>>>
  removed: readonly number[]
}

const latest = createStore<PlanChanges>()(() => ({ plan: '', descriptions: {}, removed: [] }))

function isPlanChanges(value: unknown): value is PlanChanges {
  return (
    typeof value === 'object' &&
    value !== null &&
    'plan' in value &&
    typeof value.plan === 'string' &&
    'descriptions' in value &&
    typeof value.descriptions === 'object' &&
    value.descriptions !== null &&
    Object.values(value.descriptions).every((text) => typeof text === 'string') &&
    'removed' in value &&
    Array.isArray(value.removed) &&
    value.removed.every(Number.isInteger)
  )
}

export function readPlanChanges(owner: Owner, plan: string): PlanChanges {
  const saved = parseJson(readOwn(storageName, owner) ?? '')

  return isPlanChanges(saved) && saved.plan === plan
    ? saved
    : { plan, descriptions: {}, removed: [] }
}

function findPlanChanges(owner: Owner, plan: string): PlanChanges {
  const changes = latest.getState()

  return changes.plan === plan ? changes : readPlanChanges(owner, plan)
}

export function changePlan(
  owner: Owner,
  plan: string,
  change: (changes: PlanChanges) => PlanChanges,
) {
  const changes = change(findPlanChanges(owner, plan))

  latest.setState(changes)
  saveOwn(storageName, owner, JSON.stringify(changes))
}

export function useChangesOfPlan(owner: Owner, plan: string): PlanChanges {
  const [saved] = useState(() => findPlanChanges(owner, plan))
  const changes = useStore(latest)

  return changes.plan === plan ? changes : saved
}
