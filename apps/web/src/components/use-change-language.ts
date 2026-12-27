import { useMutation } from '@tanstack/react-query'

import { browserApi } from '@/lib/api/browser'
import { useMe } from '@/lib/session/session-provider'
import { saveLanguage } from '@/locales/change-language'
import type { Language } from '@/locales/languages'

import { useMessages } from './use-messages'

export function useChangeLanguage() {
  const hasAccount = useMe() !== null
  const { showProblem } = useMessages()

  return useMutation({
    mutationFn: async (language: Language) => {
      if (hasAccount) {
        await browserApi.PATCH('/api/users/me', { body: { language } })
      }

      await saveLanguage(language)
    },
    onError: showProblem,
  })
}
