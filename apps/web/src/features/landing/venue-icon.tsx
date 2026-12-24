import styles from './venue-icon.module.css'

const drawings = {
  cafe: 'M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-5Zm11 1h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3m3-3v3m3-3v3',
  restaurant: 'M6 3v5a2.5 2.5 0 0 0 5 0V3M8.5 3v18M18 21V3c-2.5 1.5-3.5 4.5-3.5 7.5V14H18',
  shop: 'M5 8h14l-1 13H6L5 8Zm4 3V6a3 3 0 0 1 6 0v5',
  gym: 'M7 6v12M4 9v6m13-9v12m3-9v6M7 12h10',
  hotel: 'M3 5v15m0-4h18v4m0-4v-3a3 3 0 0 0-3-3h-7v6M7 9.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-5h4v5',
} as const

export type Venue = keyof typeof drawings

export function VenueIcon({ venue }: { venue: Venue }) {
  return (
    <span className={styles.badge} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d={drawings[venue]} />
      </svg>
    </span>
  )
}
