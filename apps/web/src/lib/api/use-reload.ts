import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { listenForChanges } from './announce-change'
import { findPlaces, type Change, type Places } from './changes'

export function useReload(places: Partial<Places<Change>>) {
  const queryClient = useQueryClient()
  const router = useRouter()

  useEffect(
    () =>
      listenForChanges((change) => {
        const wanted = new Set<unknown>(findPlaces(places, change))

        void queryClient.invalidateQueries({ predicate: ({ queryKey }) => wanted.has(queryKey[1]) })

        if (wanted.has('page')) {
          router.refresh()
        }
      }),
    [places, queryClient, router],
  )
}
