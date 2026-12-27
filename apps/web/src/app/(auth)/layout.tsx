import { BlueBackdrop } from '@/components/blue-backdrop'
import { LanguageSwitch } from '@/components/language-switch'
import { LogoLink } from '@/components/logo-link'
import { Providers } from '@/components/providers'
import { BarColor } from '@/components/theme/bar-color'
import { ThemeButton } from '@/components/theme/theme-button'
import { Footer } from '@/features/landing/footer'

import styles from './layout.module.css'

export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <Providers>
      <div className={styles.page}>
        <BarColor area="account" />

        <BlueBackdrop dimmed />

        <header className={styles.header}>
          <LogoLink />

          <LanguageSwitch />

          <ThemeButton />
        </header>

        <main className={styles.content}>{children}</main>

        <Footer />
      </div>
    </Providers>
  )
}
