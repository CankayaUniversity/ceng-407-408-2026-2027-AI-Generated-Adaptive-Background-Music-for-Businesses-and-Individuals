import { backgroundQueries } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'
import { isInWork, timeBetweenQuestions } from '@/lib/song-status'

function isMoving({ state, songs }: Schema<'Plan'>): boolean {
  return state === 'working' || songs.some(({ status }) => status !== null && isInWork(status))
}

export function usePlan(planId: string | undefined) {
  return backgroundQueries.useQuery(
    'get',
    '/api/plans/{plan_id}',
    { params: { path: { plan_id: planId ?? '' } } },
    {
      enabled: planId !== undefined,
      refetchInterval: ({ state }) =>
        state.data && isMoving(state.data) ? timeBetweenQuestions : false,
    },
  )
}
