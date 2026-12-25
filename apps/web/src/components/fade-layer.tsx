'use client'

import { motion, useIsPresent } from 'motion/react'
import type { ReactNode } from 'react'

import { fade, fadeOut } from '@/lib/motion'

import styles from './soft-change.module.css'

export function FadeLayer({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent()

  return (
    <motion.div
      className={isPresent ? undefined : styles.leaving}
      inert={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: fadeOut }}
      transition={fade}
    >
      {children}
    </motion.div>
  )
}
