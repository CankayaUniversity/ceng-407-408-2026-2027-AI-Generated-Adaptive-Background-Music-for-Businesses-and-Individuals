import { getLocale } from 'next-intl/server'

import { PageFrame } from '@/components/page-frame'
import { Providers } from '@/components/providers'
import { BarColor } from '@/components/theme/bar-color'
import { AdminReload } from '@/features/admin/admin-reload'
import { AdminTextsProvider } from '@/features/admin/admin-texts-provider'
import { AdminMenu } from '@/features/admin/navigation/admin-menu'
import { AdminTitle } from '@/features/admin/navigation/admin-title'
import { AppBar } from '@/features/navigation/app-bar'
import { requireModerator } from '@/lib/session/me'
import { SessionProvider } from '@/lib/session/session-provider'
import { adminTexts } from '@/locales/admin-texts'

export default async function AdminLayout({ children, params }: LayoutProps<'/[door]'>) {
  const { door } = await params
  const me = await requireModerator(door)

  return (
    <Providers>
      <AdminReload />

      <BarColor area="main" />

      <SessionProvider me={me}>
        <AdminTextsProvider texts={adminTexts[await getLocale()]}>
          <PageFrame top={<AppBar title={<AdminTitle />} />} menu={<AdminMenu />}>
            {children}
          </PageFrame>
        </AdminTextsProvider>
      </SessionProvider>
    </Providers>
  )
}
