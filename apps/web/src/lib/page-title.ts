import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import type turkish from '@/locales/tr.json'

export type PageName = keyof (typeof turkish)['pages']

export async function createPageTitle(page: PageName): Promise<Metadata> {
  const text = await getTranslations('pages')

  return { title: text(page) }
}
