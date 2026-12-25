import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { BlueBackdrop } from './blue-backdrop'
import { PageContent } from './page-content'
import styles from './page-frame.module.css'

type PageFrameProps = {
  menu: ReactNode
  phoneBar: ReactNode
  phoneTabs?: ReactNode
  player?: ReactNode
  children: ReactNode
}

export function PageFrame({ menu, phoneBar, phoneTabs, player, children }: PageFrameProps) {
  const text = useTranslations('navigation')

  return (
    <div className={styles.frame}>
      <BlueBackdrop dimmed />

      <a className={styles.skipLink} href="#content">
        {text('skip')}
      </a>

      <div className={styles.wideOnly}>{menu}</div>

      <div className={styles.phoneOnly}>{phoneBar}</div>

      <PageContent>{children}</PageContent>

      {player}

      {phoneTabs && <div className={styles.phoneOnly}>{phoneTabs}</div>}
    </div>
  )
}
