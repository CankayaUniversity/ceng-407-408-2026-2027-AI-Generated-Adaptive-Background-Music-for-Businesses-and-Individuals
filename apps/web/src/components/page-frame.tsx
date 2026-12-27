import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { BlueBackdrop } from './blue-backdrop'
import { PageContent } from './page-content'
import styles from './page-frame.module.css'

type PageFrameProps = {
  top: ReactNode
  menu: ReactNode
  phoneTabs?: ReactNode
  player?: ReactNode
  children: ReactNode
}

export function PageFrame({ top, menu, phoneTabs, player, children }: PageFrameProps) {
  const text = useTranslations('navigation')

  return (
    <div className={styles.frame}>
      <BlueBackdrop dimmed />

      <a className={styles.skipLink} href="#content">
        {text('skip')}
      </a>

      {top}

      <div className={styles.wideOnly}>{menu}</div>

      <PageContent>{children}</PageContent>

      {player}

      {phoneTabs && <div className={styles.phoneOnly}>{phoneTabs}</div>}
    </div>
  )
}
