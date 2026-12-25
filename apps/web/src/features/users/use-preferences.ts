import { useState } from 'react'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

type Preferences = Schema<'Preferences'>

export type ChangePreferences = (change: Partial<Preferences>) => void

export function usePreferences(saved: Preferences) {
  const { showProblem } = useMessages()
  const [answer, setAnswer] = useState({ saved, preferences: saved })
  const [changes, setChanges] = useState<readonly Partial<Preferences>[]>([])

  const { mutate } = api.useMutation('patch', '/api/users/me', {
    scope: { id: 'preferences' },
    onSuccess: ({ preferences }) => setAnswer({ saved, preferences }),
    onError: showProblem,
    onSettled: (_answer, _problem, { body }) =>
      setChanges((earlier) => earlier.filter((other) => other !== body.preferences)),
  })

  const known = answer.saved === saved ? answer.preferences : saved

  const changePreferences: ChangePreferences = (change) => {
    setChanges((earlier) => [...earlier, change])
    mutate({ body: { preferences: change } })
  }

  return {
    preferences: changes.reduce<Preferences>((all, change) => ({ ...all, ...change }), known),
    changePreferences,
  }
}
