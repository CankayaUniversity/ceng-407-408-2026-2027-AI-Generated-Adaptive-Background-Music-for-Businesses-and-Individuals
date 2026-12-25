import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ResetPassword } from '@/features/auth/reset-password'
import { resetPasswordAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: text('pages.resetPassword'),
    description: text('auth.reset.description'),
    address: resetPasswordAddress,
  })
}

export default function ResetPasswordPage() {
  return <ResetPassword />
}
