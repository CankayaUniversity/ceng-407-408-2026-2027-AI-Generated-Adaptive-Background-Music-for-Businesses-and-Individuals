import { replaceEqualDeep } from '@tanstack/react-query'
import { useState } from 'react'

type Values = Record<string, boolean | string>

export function hasChanges(saved: Values, changes: Partial<Values>): boolean {
  return Object.entries(changes).some(([name, value]) => value !== saved[name])
}

export function useDraft<Saved, Fields extends Values>(
  saved: Saved,
  readFields: (saved: Saved) => Fields,
) {
  const [draft, setDraft] = useState<{ saved: Saved; changes: Partial<Fields> }>({
    saved,
    changes: {},
  })

  const savedFields = readFields(saved)
  const isSameData = replaceEqualDeep(draft.saved, saved) === draft.saved
  const changes = isSameData ? draft.changes : {}

  return {
    fields: { ...savedFields, ...changes },
    isChanged: hasChanges(savedFields, changes),
    change: (next: Partial<Fields>) => setDraft({ saved, changes: { ...changes, ...next } }),
  }
}
