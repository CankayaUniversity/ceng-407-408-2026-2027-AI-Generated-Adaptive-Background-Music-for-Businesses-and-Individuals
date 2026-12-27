import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'

import { sampleCovers } from './sample-covers'
import { Section } from './section'
import styles from './venue-covers.module.css'
import { VenueIcon } from './venue-icon'

const venues = ['cafe', 'restaurant', 'shop', 'gym', 'hotel', 'home'] as const

export function VenueCovers() {
  const text = useTranslations()

  return (
    <Section id="venues" title={text('landing.venues.title')}>
      <ul className={styles.venues}>
        {venues.map((name) => (
          <li key={name} className={styles.venue}>
            <div className={styles.picture}>
              <Cover song={sampleCovers[name]} />

              <VenueIcon venue={name} />
            </div>

            <div className={styles.caption}>
              <span>{text(`venueTypes.${name}`)}</span>

              <p>{text(`landing.venues.${name}`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}
