import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

import { findStartingPoint } from './starting-points'

export function usePlanName({ mood_name: name, ...mood }: Schema<'Plan'>): string {
  const text = useTranslations()
  const point = findStartingPoint(mood)

  if (name !== null) {
    return name
  }

  return point ? text(`create.startingPoints.${point.name}`) : text('plan.ownMood')
}
