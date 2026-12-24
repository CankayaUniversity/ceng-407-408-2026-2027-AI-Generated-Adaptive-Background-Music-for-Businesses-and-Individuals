import type { Metadata, Viewport } from 'next'
import { Host_Grotesk } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import './globals.css'

const font = Host_Grotesk({ subsets: ['latin', 'latin-ext'] })

export const viewport: Viewport = { viewportFit: 'cover' }

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations('app')

  return {
    title: { default: text('name'), template: `%s · ${text('name')}` },
    description: text('description'),
    icons: { icon: '/icon.svg' },
  }
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const language = await getLocale()

  return (
    <html lang={language} className={font.className}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
