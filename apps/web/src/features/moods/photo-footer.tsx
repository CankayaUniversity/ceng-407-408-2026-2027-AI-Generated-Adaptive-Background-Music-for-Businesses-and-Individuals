import { ShieldCheckIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import styles from './photo-footer.module.css'

type PhotoFooterProps = {
  children?: ReactNode
}

export function PhotoFooter({ children }: PhotoFooterProps) {
  const text = useTranslations('mood')

  return (
    <div className={styles.footer}>
      <p className={styles.privacy}>
        <ShieldCheckIcon />

        {text('privacy')}
      </p>

      {children && <div className={styles.buttons}>{children}</div>}
    </div>
  )
}
