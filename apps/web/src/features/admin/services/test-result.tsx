import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'
import { useProblemText } from '@/lib/api/use-problem-text'

import { StateLabel } from '../parts/state-label'
import { useAdminFormats } from '../use-admin-formats'

import styles from './test-result.module.css'

type TestResultProps = {
  kind: Schema<'SavedProvider'>['settings']['kind']
  test: {
    data: Schema<'ConnectionTest'> | undefined
    error: unknown
    isError: boolean
  }
}

export function TestResult({ kind, test: { data, error, isError } }: TestResultProps) {
  const text = useTranslations('admin.services')
  const describe = useProblemText()
  const { writeSeconds } = useAdminFormats()

  if (isError) {
    return (
      <div className={styles.result}>
        <StateLabel look="bad">{describe(error)}</StateLabel>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const failure = kind === 'music' ? 'planFails' : 'fails'

  return (
    <div className={styles.result}>
      <StateLabel look={data.works ? 'good' : 'bad'}>
        {text(data.works ? 'works' : failure)}
      </StateLabel>

      <p className={styles.answer}>
        {text(kind === 'music' ? 'plan' : 'answer', { answer: data.answer })}
      </p>

      <p className={styles.time}>{writeSeconds(data.seconds)}</p>
    </div>
  )
}
