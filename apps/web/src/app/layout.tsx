import type { Metadata } from 'next'
import { Host_Grotesk } from 'next/font/google'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import './globals.css'

const font = Host_Grotesk({ subsets: ['latin', 'latin-ext'] })

export async function generateMetadata(): Promise<Metadata> {
  const text = await getTranslations('app')

  return {
    title: text('name'),
    description: text('description'),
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
