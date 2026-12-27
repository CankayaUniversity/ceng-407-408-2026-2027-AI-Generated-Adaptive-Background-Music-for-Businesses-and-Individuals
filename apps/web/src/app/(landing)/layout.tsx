import { BlueBackdrop } from '@/components/blue-backdrop'
import { BarColor } from '@/components/theme/bar-color'
import { Footer } from '@/features/landing/footer'
import { TopBar } from '@/features/landing/top-bar'

import styles from './layout.module.css'

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className={styles.page}>
      <BarColor area="landing" />

      <BlueBackdrop />

      <TopBar />

      {children}

      <Footer />
    </div>
  )
}
