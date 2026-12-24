import { Hero } from '@/features/landing/hero'
import { HowItWorks } from '@/features/landing/how-it-works'
import { TopBar } from '@/features/landing/top-bar'
import { VenueCovers } from '@/features/landing/venue-covers'

import styles from './page.module.css'

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <TopBar />

      <main>
        <Hero />

        <HowItWorks />

        <VenueCovers />
      </main>
    </div>
  )
}
