import { useTranslations } from 'next-intl'

import { BlueBackdrop } from '@/components/blue-backdrop'
import { PhoneBar } from '@/features/navigation/phone-bar'
import { PhoneTabs } from '@/features/navigation/phone-tabs'
import { Sidebar } from '@/features/navigation/sidebar'
import { Player } from '@/features/player/player'
import { PlayerProvider } from '@/features/player/player-provider'

import styles from './layout.module.css'

export default function MainLayout({ children }: LayoutProps<'/'>) {
  const text = useTranslations('navigation')

  return (
    <PlayerProvider>
      <div className={styles.frame}>
        <BlueBackdrop dimmed />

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

        <Player />

        <div className={styles.phoneOnly}>
          <PhoneTabs />
        </div>
      </div>
    </PlayerProvider>
  )
}
