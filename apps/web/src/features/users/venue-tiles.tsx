import { useTranslations } from 'next-intl'

import { VenueDrawing } from '@/components/venue-drawing'
import type { Schema } from '@/lib/api/schema-type'
import { useVenueTypeChoices } from '@/lib/choices'

import { Tiles } from './tiles'

type VenueTilesProps = {
  venue: Schema<'VenueType'> | null
  onChange: (venue: Schema<'VenueType'>) => void
}

export function VenueTiles({ venue, onChange }: VenueTilesProps) {
  const text = useTranslations('users.venue')

  const tiles = useVenueTypeChoices().map(({ value, label }) => ({
    value,
    label,
    description: text(`about.${value}`),
    icon: <VenueDrawing venue={value} />,
  }))

  return (
    <Tiles
      label={text('label')}
      type="radio"
      tiles={tiles}
      chosen={venue ? [venue] : []}
      onChange={onChange}
    />
  )
}
