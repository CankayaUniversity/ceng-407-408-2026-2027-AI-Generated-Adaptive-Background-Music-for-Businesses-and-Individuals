import { api } from '@/lib/api/browser'
import { useSettledValue } from '@/lib/use-settled-value'

import { judgeUsername } from './judge-username'

export type UsernameState = 'checking' | 'free' | 'own' | 'taken' | 'unknown' | 'wrong'

export type UsernameCheck = {
  state: UsernameState
  problem: unknown
  canSave: boolean
}

export function useUsername(name: string, ownName: string): UsernameCheck {
  const settledName = useSettledValue(name)
  const verdict = judgeUsername(name, ownName)
  const isSettled = settledName === name

  const answer = api.useQuery(
    'get',
    '/api/users/me/username',
    { params: { query: { username: name } } },
    { enabled: verdict === 'new' && isSettled },
  )

  function findState(): UsernameState {
    if (verdict !== 'new') {
      return verdict
    }

    if (isSettled && answer.isError) {
      return 'unknown'
    }

    if (!isSettled || !answer.data) {
      return 'checking'
    }

    return answer.data.is_free ? 'free' : 'taken'
  }

  const state = findState()

  return {
    state,
    problem: answer.error,
    canSave: state === 'own' || state === 'free' || state === 'unknown',
  }
}
