'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import styles from './reveal.module.css'

export function Reveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current

    if (!element || element.getBoundingClientRect().top < window.innerHeight) {
      return
    }

    element.dataset.reveal = 'waiting'

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          element.dataset.reveal = 'shown'
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={styles.reveal}>
      {children}
    </div>
  )
}
