import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { StructuredData } from '@/components/structured-data'
import { Closing } from '@/features/landing/closing'
import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { readLandingTexts } from '@/features/landing/read-landing-texts'
import { Reveal } from '@/features/landing/reveal'
import { SectionLinks } from '@/features/landing/section-links'
import { TopBar } from '@/features/landing/top-bar'
import { VenueCovers } from '@/features/landing/venue-covers'
import { homeAddress, landingAddress } from '@/lib/addresses'
import { createPublicPage } from '@/lib/public-page'
import { readMe } from '@/lib/session/me'
import { describeLanding } from '@/lib/structured-data'

export async function generateMetadata(): Promise<Metadata> {
  return createPublicPage({ ...(await readLandingTexts()), address: landingAddress })
}

export default async function LandingPage() {
  if (await readMe()) {
    redirect(homeAddress)
  }

  const text = await getTranslations('app')
  const { description } = await readLandingTexts()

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

      <StructuredData
        describe={(site) => describeLanding({ name: text('name'), description }, site)}
      />
    </>
  )
}
