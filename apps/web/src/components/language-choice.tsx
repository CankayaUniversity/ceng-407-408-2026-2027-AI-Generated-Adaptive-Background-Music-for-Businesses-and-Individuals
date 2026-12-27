'use client'

import { useLocale, useTranslations } from 'next-intl'

import { languageNames, languages } from '@/locales/languages'

import { ChoiceGroup } from './choice-group'
import { useChangeLanguage } from './use-change-language'

export function LanguageChoice() {
  const text = useTranslations('shared')
  const language = useLocale()
  const change = useChangeLanguage()

  return (
    <ChoiceGroup
      label={text('language')}
      look="segments"
      choices={languages.map((value) => ({ value, label: languageNames[value] }))}
      value={change.isPending ? change.variables : language}
      onChange={(chosen) => change.mutate(chosen)}
    />
  )
}
