'use client'

import { NextIntlClientProvider, useLocale, useMessages } from 'next-intl'
import type { ReactNode } from 'react'

import type { AdminTexts } from '@/locales/admin-texts'

type AdminTextsProviderProps = {
  texts: AdminTexts
  children: ReactNode
}

export function AdminTextsProvider({ texts, children }: AdminTextsProviderProps) {
  const messages = useMessages()

  return (
    <NextIntlClientProvider locale={useLocale()} messages={{ ...messages, admin: texts }}>
      {children}
    </NextIntlClientProvider>
  )
}
