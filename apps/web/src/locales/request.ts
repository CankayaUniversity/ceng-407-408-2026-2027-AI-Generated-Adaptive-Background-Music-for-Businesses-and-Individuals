import { cookies } from 'next/headers'
import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'

import { placeOfUsers } from '../lib/days'

import { languages, texts } from './languages'

export default getRequestConfig(async () => {
  const chosenLanguage = (await cookies()).get('language')?.value
  const locale = hasLocale(languages, chosenLanguage) ? chosenLanguage : 'tr'

  return { locale, messages: texts[locale], timeZone: placeOfUsers }
})
