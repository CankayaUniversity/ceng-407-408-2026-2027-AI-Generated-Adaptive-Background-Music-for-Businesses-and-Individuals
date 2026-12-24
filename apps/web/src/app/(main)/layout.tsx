import { useTranslations } from 'next-intl'

import { PhoneBar } from '@/features/navigation/phone-bar'
import { PhoneTabs } from '@/features/navigation/phone-tabs'
import { Sidebar } from '@/features/navigation/sidebar'

import styles from './layout.module.css'

export default function MainLayout({ children }: LayoutProps<'/'>) {
  const text = useTranslations('navigation')

  return (
    <div className={styles.frame}>
      <a className={styles.skipLink} href="#content">
        {text('skip')}
      </a>

      <div className={styles.wideOnly}>
        <Sidebar />
      </div>

      <div className={styles.phoneOnly}>
        <PhoneBar />
      </div>

      <main id="content" className={styles.content}>
        {children}
      </main>

      <div className={styles.phoneOnly}>
        <PhoneTabs />
      </div>
    </div>
  )
}
