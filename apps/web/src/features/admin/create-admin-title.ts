import type { Metadata } from 'next'
import { getLocale } from 'next-intl/server'

import { requireModerator } from '@/lib/session/me'
import { adminTexts, type AdminPageName } from '@/locales/admin-texts'

export async function createAdminTitle(page: AdminPageName): Promise<Metadata> {
  await requireModerator()

  const { name, pages } = adminTexts[await getLocale()]

  return { title: `${pages[page]} · ${name}`, robots: { index: false } }
}
