import { replaceEqualDeep } from '@tanstack/react-query'
import { useState } from 'react'

type Values = Record<string, boolean | string>

export function hasChanges(saved: Values, changes: Partial<Values>): boolean {
  return Object.entries(changes).some(([name, value]) => value !== saved[name])
}

type Draft<Saved, Fields> = { saved: Saved; changes: Partial<Fields> }

export function useDraft<Saved, Fields extends Values>(
  saved: Saved,
  readFields: (saved: Saved) => Fields,
) {
  const [draft, setDraft] = useState<Draft<Saved, Fields>>({ saved, changes: {} })

  const savedFields = readFields(saved)

  const findChanges = (known: Draft<Saved, Fields>): Partial<Fields> =>
    replaceEqualDeep(known.saved, saved) === known.saved ? known.changes : {}

  const changes = findChanges(draft)

  return {
    fields: { ...savedFields, ...changes },
    isChanged: hasChanges(savedFields, changes),
    change: (next: Partial<Fields>) =>
      setDraft((known) => ({ saved, changes: { ...findChanges(known), ...next } })),
  }
}
