import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { SignUp } from '@/features/auth/sign-up'
import { homeAddress, signUpAddress } from '@/lib/addresses'
import { readData } from '@/lib/api/read-data'
import { serverApi } from '@/lib/api/server'
import { readSiteInformation } from '@/lib/api/site-information'
import { createPublicPage } from '@/lib/public-page'
import { readMe } from '@/lib/session/me'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: text('pages.signUp'),
    description: text('auth.signUp.description'),
    address: signUpAddress,
  })
}

export default async function SignUpPage() {
  if (await readMe()) {
    redirect(homeAddress)
  }

  const { sign_up_is_open: isOpen } = await readData(serverApi.GET('/api/auth/options'))
  const { contact_email: contactEmail } = await readSiteInformation()

  return <SignUp isOpen={isOpen} contactEmail={contactEmail} />
}
