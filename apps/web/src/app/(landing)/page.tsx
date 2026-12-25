import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { StructuredData } from '@/components/structured-data'
import { Closing } from '@/features/landing/closing'
import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { Reveal } from '@/features/landing/reveal'
import { SectionLinks } from '@/features/landing/section-links'
import { TopBar } from '@/features/landing/top-bar'
import { VenueCovers } from '@/features/landing/venue-covers'
import { homeAddress, landingAddress } from '@/lib/addresses'
import { formatPageTitle } from '@/lib/page-title'
import { createPublicPage } from '@/lib/public-page'
import { readMe } from '@/lib/session/me'
import { describeLanding } from '@/lib/structured-data'

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations()

  return createPublicPage({
    title: { absolute: formatPageTitle(text('app.name'), text('tabTitles.landing')) },
    description: text('landing.description'),
    address: landingAddress,
  })
}

export default async function LandingPage() {
  if (await readMe()) {
    redirect(homeAddress)
  }

  const text = await getTranslations()
  const name = text('app.name')
  const description = text('landing.description')

  return (
    <>
      <TopBar>
        <SectionLinks />
      </TopBar>

      <main>
        <Hero />

        <Reveal>
          <HowItWorks />
        </Reveal>

        <Reveal>
          <VenueCovers />
        </Reveal>

        <Closing />
      </main>

      <StructuredData describe={(site) => describeLanding({ name, description }, site)} />
    </>
  )
}
