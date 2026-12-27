'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { bringIntoView } from '@/lib/bring-into-view'

import hidden from './hidden.module.css'
import styles from './step-place.module.css'

type StepPlaceProps = {
  step: object | string
  label: string
  children: ReactNode
}

export function StepPlace({ step, label, children }: StepPlaceProps) {
  const place = useRef<HTMLDivElement>(null)
  const shownStep = useRef(step)

  useEffect(() => {
    const element = place.current

    if (!element || shownStep.current === step) {
      return
    }

    const focused = document.activeElement
    const isFocusFree = focused === document.body || element.contains(focused)

    shownStep.current = step
    bringIntoView(element)

    if (isFocusFree) {
      element.focus({ preventScroll: true })
    }
  }, [step])

  return (
    <div ref={place} className={styles.place} tabIndex={-1}>
      <p className={hidden.text} role="status">
        {label}
      </p>

      {children}
    </div>
  )
}
