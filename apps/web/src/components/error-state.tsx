'use client'

import { useTranslations } from 'next-intl'

import { useProblemText } from '@/lib/api/use-problem-text'

import { Button } from './button'
import styles from './error-state.module.css'

type ErrorStateProps = {
  problem: unknown
  onRetry: () => void
}

export function ErrorState({ problem, onRetry }: ErrorStateProps) {
  const text = useTranslations('shared')
  const describe = useProblemText()

  return (
    <div className={styles.state} role="alert">
      <p>{describe(problem)}</p>

      <Button onClick={onRetry}>{text('tryAgain')}</Button>
    </div>
  )
}
