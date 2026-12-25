import { VenueDrawing } from '@/components/venue-drawing'
import type { Schema } from '@/lib/api/schema-type'

import styles from './venue-icon.module.css'

export function VenueIcon({ venue }: { venue: Schema<'VenueType'> }) {
  return (
    <span className={styles.badge} aria-hidden="true">
      <VenueDrawing venue={venue} />
    </span>
  )
}
