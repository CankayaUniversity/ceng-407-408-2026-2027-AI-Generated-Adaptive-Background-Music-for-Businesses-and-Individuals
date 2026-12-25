import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { PasswordRequest } from '@/features/auth/password-request'
import { forgotPasswordAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: text('tabTitles.forgotPassword'),
    description: text('auth.forgot.description'),
    address: forgotPasswordAddress,
  })
}

export default function ForgotPasswordPage() {
  return <PasswordRequest />
}
