import { BlueBackdrop } from '@/components/blue-backdrop'
import { Closing } from '@/features/landing/closing'
import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { Reveal } from '@/features/landing/reveal'
import { TopBar } from '@/features/landing/top-bar'
import { VenueCovers } from '@/features/landing/venue-covers'

import styles from './page.module.css'

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <BlueBackdrop />

      <TopBar />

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
    </div>
  )
}
