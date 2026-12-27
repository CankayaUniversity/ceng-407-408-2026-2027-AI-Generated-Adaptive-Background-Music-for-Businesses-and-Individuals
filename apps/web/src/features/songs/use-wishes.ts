import { useState } from 'react'

import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { createWishes, readWishes, type Wishes, type WishesChange } from './wishes'

export function useWishes(plan: Schema<'Plan'> | undefined) {
  const moods = api.useQuery('get', '/api/moods')
  const [changes, setChanges] = useState<Partial<Wishes>>({})
  const rooms = moods.data?.items
  const start = plan ? readWishes(plan) : createWishes(rooms?.[0])

  return {
    moods,
    rooms,
    wishes: { ...start, ...changes },
    isUnknown: moods.isPending && !plan && !changes.mood,
    change: (change: WishesChange) => setChanges((current) => ({ ...current, ...change })),
  }
}

export type WishesForm = ReturnType<typeof useWishes>
