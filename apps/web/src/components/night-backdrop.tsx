'use client'

import { SparklesIcon } from '@heroicons/react/24/solid'
import { clsx } from 'clsx'
import { useInView } from 'motion/react'
import { useId, useRef } from 'react'

import { MusicPattern } from './music-pattern'
import { nightCorner, nightWaves } from './night-shapes'

import styles from './night-backdrop.module.css'

export function NightBackdrop({ still = false }: { still?: boolean }) {
  const id = useId()
  const backdrop = useRef<HTMLDivElement>(null)
  const isVisible = useInView(backdrop)

  return (
    <div
      ref={backdrop}
      className={clsx(styles.backdrop, still && styles.still, !isVisible && styles.paused)}
      aria-hidden="true"
    >
      <svg className={styles.corner} viewBox="0 0 1200 1000" preserveAspectRatio="none">
        <linearGradient id={`${id}corner`} x2="1" y2="1">
          <stop className={styles.green} />

          <stop className={styles.clear} offset="1" />
        </linearGradient>

        <path fill={`url(#${id}corner)`} d={nightCorner} />
      </svg>

      {nightWaves.map(({ name, line }) => (
        <svg
          key={name}
          className={clsx(styles.wave, styles[name])}
          viewBox="0 0 2400 1000"
          preserveAspectRatio="none"
        >
          <linearGradient id={`${id}${name}`} x2="0.5" spreadMethod="repeat">
            <stop className={styles.violet} />

            <stop className={styles.mint} offset="0.35" />

            <stop className={styles.purple} offset="0.7" />

            <stop className={styles.violet} offset="1" />
          </linearGradient>

          <path fill={`url(#${id}${name})`} d={line} />
        </svg>
      ))}

      <MusicPattern aroundText />

      <SparklesIcon className={styles.firstSpark} />

      <SparklesIcon className={styles.secondSpark} />
    </div>
  )
}
