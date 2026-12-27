import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import styles from './photo-footer.module.css'
import { PhotoPrivacy } from './photo-privacy'

type PhotoFooterProps = {
  children?: ReactNode
}

export function PhotoFooter({ children }: PhotoFooterProps) {
  const text = useTranslations('mood')

  return (
    <div className={styles.footer}>
      <PhotoPrivacy>{text('privacy')}</PhotoPrivacy>

      {children && <div className={styles.buttons}>{children}</div>}
    </div>
  )
}
