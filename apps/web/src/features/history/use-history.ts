import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { joinPages, pageByPage } from '@/lib/api/pages'

const noPlays = { pages: [{ items: [], next: null }], pageParams: [null] }

export function useHistory() {
  const text = useTranslations('history')
  const { showMessage, showProblem } = useMessages()
  const queryClient = useQueryClient()
  const query = api.useInfiniteQuery('get', '/api/plays', {}, pageByPage)
  const { queryKey } = api.queryOptions('get', '/api/plays', {})

  const clearing = api.useMutation('delete', '/api/plays', {
    onSuccess: () => {
      queryClient.setQueryData(queryKey, noPlays)
      showMessage(text('cleared'))
    },
    onError: showProblem,
  })

  return {
    query,
    plays: query.data && !clearing.isPending ? joinPages(query.data) : [],
    clear: () => clearing.mutate({}),
  }
}
