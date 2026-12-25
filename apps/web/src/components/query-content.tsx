'use client'

import type { ReactNode } from 'react'

import { ErrorState } from './error-state'
import { SoftChange } from './soft-change'

type QueryContentProps<Data> = {
  query: {
    data: Data | undefined
    error: unknown
    isError: boolean
    refetch: () => Promise<unknown>
  }
  loading: ReactNode
  children: (data: Data) => ReactNode
}

export function QueryContent<Data>({ query, loading, children }: QueryContentProps<Data>) {
  if (query.data !== undefined) {
    return <SoftChange name="content">{children(query.data)}</SoftChange>
  }

  if (query.isError) {
    return (
      <SoftChange name="problem">
        <ErrorState problem={query.error} onRetry={() => void query.refetch()} />
      </SoftChange>
    )
  }

  return <SoftChange name="loading">{loading}</SoftChange>
}
