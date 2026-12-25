import { motion, useIsPresent } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'

import { fade } from '@/lib/motion'

import styles from './step-slide.module.css'

export type Direction = -1 | 0 | 1

const distance = 16

const slide = {
  enter: (direction: Direction) => ({ opacity: 0, x: direction * distance }),
  shown: { opacity: 1, x: 0 },
  leave: (direction: Direction) => ({ opacity: 0, x: -direction * distance }),
}

type StepSlideProps = {
  direction: Direction
  title: string
  hint: string
  children: ReactNode
}

export function StepSlide({ direction, title, hint, children }: StepSlideProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const isPresent = useIsPresent()

  useEffect(() => {
    if (isPresent && direction !== 0) {
      heading.current?.focus()
    }
  }, [direction, isPresent])

  return (
    <motion.section
      className={isPresent ? styles.slide : styles.leaving}
      inert={!isPresent}
      custom={direction}
      variants={slide}
      initial="enter"
      animate="shown"
      exit="leave"
      transition={fade}
    >
      <header>
        <h2 ref={heading} className={styles.title} tabIndex={-1}>
          {title}
        </h2>

        <p className={styles.hint}>{hint}</p>
      </header>

      {children}
    </motion.section>
  )
}
