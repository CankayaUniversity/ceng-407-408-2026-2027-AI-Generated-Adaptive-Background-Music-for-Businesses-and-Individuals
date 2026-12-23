import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export type PageName =
  'create' | 'explore' | 'history' | 'home' | 'library' | 'mood' | 'notifications' | 'search'

export async function createPageTitle(page: PageName): Promise<Metadata> {
  const text = await getTranslations('navigation')

  return { title: text(page) }
}
