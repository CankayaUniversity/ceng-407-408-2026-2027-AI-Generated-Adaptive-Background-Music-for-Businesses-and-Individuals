import type { ReactNode } from 'react'

import styles from './stack.module.css'

type StackProps = {
  isWaiting?: boolean
  onUse?: () => void
  children: ReactNode
}

export function Stack({ isWaiting = false, onUse, children }: StackProps) {
  return (
    <div className={styles.stack} aria-busy={isWaiting} onClick={onUse}>
      {children}
    </div>
  )
}
