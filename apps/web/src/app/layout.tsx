import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import { ConnectionHint } from '@/components/connection-hint'
import { CookieProvider } from '@/components/cookies/cookie-provider'
import { Messages } from '@/components/messages'
import { NonceProvider } from '@/components/nonce'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { formatPageTitle } from '@/lib/page-title'
import { nonceHeader } from '@/lib/request-headers'
import { readSiteAddress } from '@/lib/site-address'
import { readTheme, themeCookie } from '@/lib/theme'

import { font } from './font'

import './globals.css'
import './springs.css'
import './transitions.css'

export const viewport: Viewport = {
  viewportFit: 'cover',
  colorScheme: 'light dark',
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
  const theme = readTheme((await cookies()).get(themeCookie)?.value)

  return (
    <html lang={language} className={font.className} data-theme={theme}>
      <body>
        <NextIntlClientProvider>
          <NonceProvider nonce={nonce}>
            <ThemeProvider first={theme}>
              <CookieProvider>{children}</CookieProvider>

              <Messages />

              <ConnectionHint />
            </ThemeProvider>
          </NonceProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
