import { clsx } from 'clsx'

import styles from './blue-backdrop.module.css'

export function BlueBackdrop({ dimmed = false }: { dimmed?: boolean }) {
  return <div className={clsx(styles.backdrop, dimmed && styles.dimmed)} aria-hidden="true" />
}
