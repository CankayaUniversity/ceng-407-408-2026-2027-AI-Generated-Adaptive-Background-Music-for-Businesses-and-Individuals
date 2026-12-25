import { useTranslations } from 'next-intl'

import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'

export function useSaveService() {
  const text = useTranslations('admin.services')
  const { showMessage, showProblem } = useMessages()

  return api.useMutation('put', '/api/admin/providers', {
    onSuccess: () => showMessage(text('saved')),
    onError: showProblem,
  })
}
