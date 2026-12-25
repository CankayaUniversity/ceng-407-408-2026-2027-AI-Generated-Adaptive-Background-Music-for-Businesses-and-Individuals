import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

export function useDeviceName(): (device: Schema<'Device'>) => string {
  const text = useTranslations('settings.security')

  return ({ browser, system }) =>
    [browser, system].filter((part) => part !== null).join(', ') || text('unknownDevice')
}
