import type { Viewport } from 'next'

import { BlueBackdrop } from '@/components/blue-backdrop'
import { Footer } from '@/features/landing/footer'
import { createBarColor } from '@/lib/bar-colors'

import styles from './layout.module.css'

export const viewport: Viewport = { themeColor: createBarColor('landing') }

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className={styles.page}>
      <BlueBackdrop />

      {children}

      <Footer />
    </div>
  )
}
