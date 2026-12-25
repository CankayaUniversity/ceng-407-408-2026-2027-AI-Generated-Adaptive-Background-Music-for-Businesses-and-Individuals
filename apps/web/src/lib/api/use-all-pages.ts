import { useEffect } from 'react'

type Query = {
  hasNextPage: boolean
  isFetching: boolean
  isFetchNextPageError: boolean
  fetchNextPage: () => Promise<unknown>
}

export function useAllPages(query: Query) {
  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = query
  const canGoOn = hasNextPage && !isFetching && !isFetchNextPageError

  useEffect(() => {
    if (canGoOn) {
      void fetchNextPage()
    }
  }, [canGoOn, fetchNextPage])
}
