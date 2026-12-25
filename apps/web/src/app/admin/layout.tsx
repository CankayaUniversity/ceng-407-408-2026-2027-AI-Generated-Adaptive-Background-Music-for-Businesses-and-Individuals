import { getLocale } from 'next-intl/server'

import { PageFrame } from '@/components/page-frame'
import { Providers } from '@/components/providers'
import { AdminReload } from '@/features/admin/admin-reload'
import { AdminTextsProvider } from '@/features/admin/admin-texts-provider'
import { AdminMenu } from '@/features/admin/navigation/admin-menu'
import { AdminPhoneBar } from '@/features/admin/navigation/admin-phone-bar'
import { requireModerator } from '@/lib/session/me'
import { SessionProvider } from '@/lib/session/session-provider'
import { adminTexts } from '@/locales/admin-texts'

export default async function AdminLayout({ children }: LayoutProps<'/admin'>) {
  const me = await requireModerator()

  return (
    <Providers>
      <AdminReload />

      <SessionProvider me={me}>
        <AdminTextsProvider texts={adminTexts[await getLocale()]}>
          <PageFrame menu={<AdminMenu />} phoneBar={<AdminPhoneBar />}>
            {children}
          </PageFrame>
        </AdminTextsProvider>
      </SessionProvider>
    </Providers>
  )
}
