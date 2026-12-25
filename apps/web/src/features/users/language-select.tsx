import { useMutation } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'

import { Select } from '@/components/select'
import { useMessages } from '@/components/use-messages'
import { browserApi } from '@/lib/api/browser'
import { saveLanguage } from '@/locales/change-language'
import { languageNames, languages, type Language } from '@/locales/languages'

async function changeLanguage(language: Language) {
  await browserApi.PATCH('/api/users/me', { body: { language } })
  await saveLanguage(language)
}

export function LanguageSelect() {
  const text = useTranslations('shared')
  const { showProblem } = useMessages()
  const language = useLocale()
  const change = useMutation({ mutationFn: changeLanguage, onError: showProblem })

  return (
    <Select
      label={text('language')}
      choices={languages.map((value) => ({ value, label: languageNames[value] }))}
      value={change.isPending ? change.variables : language}
      isDisabled={change.isPending}
      onChange={(chosen) => change.mutate(chosen)}
    />
  )
}
