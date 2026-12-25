'use client'

import { AnimatePresence } from 'motion/react'
import type { ReactNode } from 'react'

import { FadeLayer } from './fade-layer'
import styles from './soft-change.module.css'

type SoftChangeProps = {
  name: string
  children: ReactNode
}

export function SoftChange({ name, children }: SoftChangeProps) {
  return (
    <div className={styles.content}>
      <AnimatePresence initial={false}>
        <FadeLayer key={name}>{children}</FadeLayer>
      </AnimatePresence>
    </div>
  )
}
