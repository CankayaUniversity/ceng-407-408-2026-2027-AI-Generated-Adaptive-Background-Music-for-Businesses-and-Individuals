import { useTranslations } from 'next-intl'

import type { Schema } from './api/schema-type'

export const genres = [
  'acoustic',
  'ambient',
  'anatolian',
  'bossa_nova',
  'classical',
  'electronic',
  'folk',
  'funk',
  'hip_hop',
  'house',
  'indie',
  'jazz',
  'lofi',
  'pop',
  'rock',
  'soul',
] as const satisfies readonly Schema<'Genre'>[]

export const venueTypes = [
  'cafe',
  'restaurant',
  'bar',
  'shop',
  'gym',
  'hotel',
  'office',
  'home',
] as const satisfies readonly Schema<'VenueType'>[]

export const visibilities = [
  'private',
  'unlisted',
  'public',
] as const satisfies readonly Schema<'Visibility'>[]

export const reportReasons = [
  'copyright',
  'harmful',
  'spam',
  'other',
] as const satisfies readonly Schema<'ReportReason'>[]

export function useGenreChoices() {
  const text = useTranslations('genres')

  return genres.map((value) => ({ value, label: text(value) }))
}

export function useVenueTypeChoices() {
  const text = useTranslations('venueTypes')

  return venueTypes.map((value) => ({ value, label: text(value) }))
}

export function useVisibilityChoices() {
  const text = useTranslations('visibilities')

  return visibilities.map((value) => ({ value, label: text(value) }))
}

export function useReportReasonChoices() {
  const text = useTranslations('reportReasons')

  return reportReasons.map((value) => ({ value, label: text(value) }))
}
