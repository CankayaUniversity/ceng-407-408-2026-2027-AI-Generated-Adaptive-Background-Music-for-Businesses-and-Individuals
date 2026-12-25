import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { AuthCard } from '@/features/auth/auth-card'
import { LoginForm } from '@/features/auth/login-form'
import { OtherPage } from '@/features/auth/other-page'
import { loginAddress, readReturnAddress } from '@/lib/addresses'
import { readSiteInformation } from '@/lib/api/site-information'
import { createPublicPage } from '@/lib/public-page'
import { readVisitor } from '@/lib/session/me'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: text('pages.login'),
    description: text('auth.login.description'),
    address: loginAddress,
  })
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const text = await getTranslations()
  const returnAddress = readReturnAddress((await searchParams).next)
  const visitor = await readVisitor()

  if (visitor.name === 'person') {
    redirect(returnAddress)
  }

  const { contact_email: contactEmail } = await readSiteInformation()

  return (
    <AuthCard title={text('pages.login')} description={text('auth.login.description')}>
      <LoginForm
        returnAddress={returnAddress}
        blockedMessage={visitor.name === 'blocked' ? visitor.message : null}
        contactEmail={contactEmail}
      />

      <OtherPage
        question={text('auth.login.newHere')}
        href="/sign-up"
        label={text('pages.signUp')}
      />
    </AuthCard>
  )
}
