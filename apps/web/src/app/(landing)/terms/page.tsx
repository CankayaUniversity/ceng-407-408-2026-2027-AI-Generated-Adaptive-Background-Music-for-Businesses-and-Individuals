import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { TopBar } from '@/features/landing/top-bar'
import { LegalPage } from '@/features/legal/legal-page'
import { Operator } from '@/features/legal/operator'
import { termsAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'
import { legalTexts } from '@/locales/legal-texts'

const changedOn = new Date('2026-12-25')

export async function generateMetadata(): Promise<Metadata> {
  const pages = await getTranslations('pages')
  const { terms } = legalTexts[await getLocale()]

  return createPublicPage({
    title: pages('terms'),
    description: terms.description,
    address: termsAddress,
  })
}

export default async function TermsPage() {
  const pages = await getTranslations('pages')
  const { terms } = legalTexts[await getLocale()]

  return (
    <>
      <TopBar />

      <main>
        <LegalPage
          title={pages('terms')}
          document={terms}
          changedOn={changedOn}
          facts={{ copyright: <Operator /> }}
        />
      </main>
    </>
  )
}
