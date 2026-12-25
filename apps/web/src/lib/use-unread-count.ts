import { backgroundQueries } from './api/browser'
import { useMe } from './session/session-provider'

const timeBetweenQuestions = 60_000

export function useUnreadCount(): number {
  const isSignedIn = useMe() !== null

  const { data } = backgroundQueries.useQuery(
    'get',
    '/api/notifications/count',
    {},
    {
      enabled: isSignedIn,
      refetchInterval: timeBetweenQuestions,
      refetchOnWindowFocus: 'always',
    },
  )

  return data?.unread ?? 0
}
