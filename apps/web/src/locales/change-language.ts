'use server'

import { cookies } from 'next/headers'
import { hasLocale } from 'next-intl'

import { languages } from './languages'

const oneYear = 365 * 24 * 60 * 60

export async function saveLanguage(language: unknown) {
  if (!hasLocale(languages, language)) {
    return
  }

  const savedChoices = await cookies()

  savedChoices.set('language', language, { httpOnly: true, maxAge: oneYear, sameSite: 'lax' })
}

export async function changeLanguage(form: FormData) {
  await saveLanguage(form.get('language'))
}
