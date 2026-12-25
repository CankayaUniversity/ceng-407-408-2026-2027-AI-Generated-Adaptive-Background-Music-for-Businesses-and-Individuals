import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import { ConnectionHint } from '@/components/connection-hint'
import { CookieProvider } from '@/components/cookies/cookie-provider'
import { Messages } from '@/components/messages'
import { NonceProvider } from '@/components/nonce'
import { createBarColor } from '@/lib/bar-colors'
import { formatPageTitle } from '@/lib/page-title'
import { nonceHeader } from '@/lib/request-headers'
import { readSiteAddress } from '@/lib/site-address'

import { font } from './font'

import './globals.css'

export const viewport: Viewport = {
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: createBarColor('main'),
}

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations('app')

  return {
    metadataBase: readSiteAddress(await headers()),
    title: { default: text('name'), template: formatPageTitle('%s', text('name')) },
    description: text('description'),
    robots: { index: false },
    openGraph: { type: 'website', siteName: text('name') },
    icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
    appleWebApp: { title: text('name') },
  }
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const language = await getLocale()
  const nonce = (await headers()).get(nonceHeader) ?? undefined

  return (
    <html lang={language} className={font.className}>
      <body>
        <NextIntlClientProvider>
          <NonceProvider nonce={nonce}>
            <CookieProvider>{children}</CookieProvider>

            <Messages />

            <ConnectionHint />
          </NonceProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
