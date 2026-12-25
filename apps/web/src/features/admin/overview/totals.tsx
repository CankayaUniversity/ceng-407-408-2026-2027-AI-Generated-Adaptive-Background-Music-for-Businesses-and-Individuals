import { useTranslations } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

import { useAdminFormats } from '../use-admin-formats'

import styles from './totals.module.css'

export function Totals({ dashboard }: { dashboard: Schema<'Dashboard'> }) {
  const text = useTranslations('admin.overview')
  const { writeCount, writeMoney } = useAdminFormats()

  const totals = {
    users: writeCount(dashboard.users),
    songs: writeCount(dashboard.songs),
    plays: writeCount(dashboard.plays),
    problems: writeCount(dashboard.problems),
    cost: writeMoney(dashboard.cost),
  }

  return (
    <dl className={styles.totals}>
      {(['users', 'songs', 'plays', 'problems', 'cost'] as const).map((name) => (
        <div key={name} className={styles.total}>
          <dt className={styles.name}>{text(name)}</dt>

          <dd className={styles.value}>{totals[name]}</dd>
        </div>
      ))}
    </dl>
  )
}
