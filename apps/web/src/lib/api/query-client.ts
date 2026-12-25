import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { ApiProblem, ConnectionProblem, reportUnknown } from './problem'

const mostRetries = 2

export function shouldTryAgain(failures: number, problem: unknown): boolean {
  const canPass =
    problem instanceof ConnectionProblem || (problem instanceof ApiProblem && problem.status >= 500)

  return canPass && failures < mostRetries
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: reportUnknown }),
    mutationCache: new MutationCache({ onError: reportUnknown }),

    defaultOptions: {
      queries: { retry: shouldTryAgain, staleTime: 30_000 },
    },
  })
}
