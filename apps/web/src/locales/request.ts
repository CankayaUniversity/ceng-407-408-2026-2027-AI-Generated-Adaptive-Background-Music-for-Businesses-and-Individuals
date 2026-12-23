import { cookies } from 'next/headers'
import { getRequestConfig } from 'next-intl/server'

import english from './en.json'
import turkish from './tr.json'

export default getRequestConfig(async () => {
  const chosenLanguage = (await cookies()).get('language')?.value

  if (chosenLanguage === 'en') {
    return { locale: 'en', messages: english }
  }

  return { locale: 'tr', messages: turkish }
})
