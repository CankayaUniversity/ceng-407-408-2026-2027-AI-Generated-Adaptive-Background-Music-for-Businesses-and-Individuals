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

      <Sidebar />

      <PhoneBar />

      <main id="content" className={styles.content}>
        {children}
      </main>

      <PhoneTabs />
    </div>
  )
}
