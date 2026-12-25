import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { TopBar } from '@/features/landing/top-bar'
import { Companies } from '@/features/legal/companies'
import { LegalPage } from '@/features/legal/legal-page'
import { Operator } from '@/features/legal/operator'
import { privacyAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'
import { legalTexts } from '@/locales/legal-texts'

const changedOn = new Date('2026-12-25')

export async function generateMetadata(): Promise<Metadata> {
  const titles = await getTranslations('tabTitles')
  const { privacy } = legalTexts[await getLocale()]

  return createPublicPage({
    title: titles('privacy'),
    description: privacy.description,
    address: privacyAddress,
  })
}

export default async function PrivacyPage() {
  const pages = await getTranslations('pages')
  const { privacy } = legalTexts[await getLocale()]

  return (
    <>
      <TopBar />

      <main>
        <LegalPage
          title={pages('privacy')}
          document={privacy}
          changedOn={changedOn}
          facts={{ operator: <Operator />, companies: <Companies /> }}
        />
      </main>
    </>
  )
}
