import { useTranslations } from 'next-intl'

import type { Schema } from './api/schema-type'

export function useFailureText(): (reason: Schema<'FailureReason'>) => string {
  const text = useTranslations('songFailures')

  return (reason) => text(reason)
}
