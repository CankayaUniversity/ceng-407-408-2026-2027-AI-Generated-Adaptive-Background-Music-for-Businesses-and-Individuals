import type { Metadata } from 'next'
import { getLocale } from 'next-intl/server'

import { requireModerator } from '@/lib/session/me'
import { adminTexts, type AdminPageName } from '@/locales/admin-texts'

type AdminPageProps = { params: Promise<{ door: string }> }

export function createAdminTitle(page: AdminPageName) {
  return async ({ params }: AdminPageProps): Promise<Metadata> => {
    await requireModerator((await params).door)

    const { name, pages } = adminTexts[await getLocale()]

    return { title: `${pages[page]} · ${name}`, robots: { index: false } }
  }
}
