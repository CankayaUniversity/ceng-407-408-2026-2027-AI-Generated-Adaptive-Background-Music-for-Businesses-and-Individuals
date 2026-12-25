import type { MetadataRoute } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { landingAddress } from '@/lib/addresses'
import { startColor } from '@/lib/bar-colors'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const text = await getTranslations('app')

  return {
    id: landingAddress,
    name: text('name'),
    short_name: text('name'),
    lang: await getLocale(),
    start_url: landingAddress,
    scope: landingAddress,
    display: 'standalone',
    background_color: startColor,
    theme_color: startColor,
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
