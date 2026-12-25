import { clsx } from 'clsx'
import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

import { StateLabel, type StateLook } from '../parts/state-label'
import { useAdminFormats } from '../use-admin-formats'

import { findBudgetLevel, findBudgetShare, type BudgetLevel } from './budget-level'
import styles from './budget-use.module.css'

const looks: Record<BudgetLevel, StateLook> = {
  none: 'warning',
  calm: 'good',
  warning: 'warning',
  full: 'bad',
}

export function BudgetUse({ budget }: { budget: Schema<'Budget'> }) {
  const text = useTranslations('admin.budget')
  const { writeMoney, writeShare } = useAdminFormats()
  const share = findBudgetShare(budget)
  const level = findBudgetLevel(share)
  const spent = writeMoney(budget.spent_this_month)

  const summary =
    budget.monthly_budget === null
      ? text('spentOnly', { spent })
      : text('spent', { spent, limit: writeMoney(budget.monthly_budget) })

  return (
    <div className={styles.use}>
      <p className={styles.summary}>{summary}</p>

      {share !== null && (
        <div
          className={styles.track}
          role="meter"
          aria-label={text('month')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
          aria-valuetext={writeShare(share)}
        >
          <div
            className={clsx(styles.fill, styles[level])}
            style={{ inlineSize: `${share * 100}%` }}
          />
        </div>
      )}

      <StateLabel look={looks[level]}>{text(level)}</StateLabel>
    </div>
  )
}
