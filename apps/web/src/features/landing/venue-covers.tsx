import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'

import { Section } from './section'
import styles from './venue-covers.module.css'
import { VenueIcon } from './venue-icon'

const venues = [
  { name: 'cafe', mood: { valence: 0.5, texture: -0.6, energy: -0.6 } },
  { name: 'restaurant', mood: { valence: 0.4, texture: -0.4, energy: 0 } },
  { name: 'shop', mood: { valence: 0.7, texture: 0, energy: 0.6 } },
  { name: 'gym', mood: { valence: 0.2, texture: 0.9, energy: 0.8 } },
  { name: 'hotel', mood: { valence: -0.2, texture: -0.7, energy: -0.5 } },
  { name: 'home', mood: { valence: 0.1, texture: -0.2, energy: 0.6 } },
] as const

export function VenueCovers() {
  const text = useTranslations()

  return (
    <Section id="venues" title={text('landing.venues.title')}>
      <ul className={styles.venues}>
        {venues.map(({ name, mood }) => (
          <li key={name} className={styles.venue}>
            <div className={styles.picture}>
              <Cover mood={mood} />

              <VenueIcon venue={name} />
            </div>

            <span>{text(`venueTypes.${name}`)}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}
