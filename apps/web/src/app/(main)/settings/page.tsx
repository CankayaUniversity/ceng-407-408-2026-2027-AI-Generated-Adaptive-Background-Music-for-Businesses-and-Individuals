import { getTranslations } from 'next-intl/server'

import { PageHeader } from '@/components/page-header'
import { SecurityCard } from '@/features/auth/security-card'
import { AccountCard } from '@/features/users/account-card'
import { LeaveCard } from '@/features/users/leave-card'
import { PreferenceCards } from '@/features/users/preference-cards'
import { createPageTitle } from '@/lib/page-title'
import { requireMe } from '@/lib/session/me'

export const generateMetadata = () => createPageTitle('settings')

export default async function SettingsPage() {
  const text = await getTranslations('pages')
  const { email, preferences } = await requireMe()

  return (
    <>
      <PageHeader title={text('settings')} />

      <AccountCard email={email} />

      <PreferenceCards saved={preferences} />

      <SecurityCard email={email} />

      <LeaveCard email={email} />
    </>
  )
}
