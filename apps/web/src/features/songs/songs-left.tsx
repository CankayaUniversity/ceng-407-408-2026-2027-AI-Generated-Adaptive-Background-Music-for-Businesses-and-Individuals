import NumberFlow from '@number-flow/react'
import { useLocale, useTranslations } from 'next-intl'

import { useNonce } from '@/components/nonce'
import { fade, writeTiming } from '@/lib/motion'

const timing = writeTiming(fade)

export function SongsLeft({ count }: { count: number }) {
  const text = useTranslations('create')
  const locale = useLocale()
  const nonce = useNonce()

  return text.rich('leftToday', {
    count,
    left: () => (
      <NumberFlow
        value={count}
        locales={locale}
        nonce={nonce}
        transformTiming={timing}
        opacityTiming={timing}
      />
    ),
  })
}
