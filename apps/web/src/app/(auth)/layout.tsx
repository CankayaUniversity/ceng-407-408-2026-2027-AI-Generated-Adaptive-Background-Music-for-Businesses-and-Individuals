import type { Viewport } from 'next'

import { BlueBackdrop } from '@/components/blue-backdrop'
import { LogoLink } from '@/components/logo-link'
import { Providers } from '@/components/providers'
import { Footer } from '@/features/landing/footer'
import { createBarColor } from '@/lib/bar-colors'

import styles from './layout.module.css'

export const viewport: Viewport = { themeColor: createBarColor('account') }

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <Providers>
      <div className={styles.page}>
        <BlueBackdrop dimmed />

        <header>
          <LogoLink />
        </header>

        <main className={styles.content}>{children}</main>

        <Footer />
      </div>
    </Providers>
  )
}
