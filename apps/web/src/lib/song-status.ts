import { backgroundQueries } from './api/browser'
import type { Schema } from './api/schema-type'
import { useMe } from './session/session-provider'

type SongStatus = Schema<'SongStatus'>

export const timeBetweenQuestions = 2000

export function isInWork({ state }: SongStatus): boolean {
  return state === 'waiting' || state === 'working'
}

export function useNewestSongs(): readonly SongStatus[] | undefined {
  const { data } = backgroundQueries.useQuery('get', '/api/songs', undefined, {
    enabled: useMe() !== null,
    refetchIntervalInBackground: true,
    refetchInterval: ({ state }) =>
      state.data?.items.some(isInWork) ? timeBetweenQuestions : false,
  })

  return data?.items
}
