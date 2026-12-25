import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Card } from '@/components/card'
import type { Schema } from '@/lib/api/schema-type'

import { StateLabel } from '../parts/state-label'
import { useAdminFormats } from '../use-admin-formats'

import styles from './service-card.module.css'

type ServiceCardProps = {
  kind: Schema<'SavedProvider'>['settings']['kind']
  saved: Schema<'SavedProvider'> | undefined
  children: ReactNode
}

export function ServiceCard({ kind, saved, children }: ServiceCardProps) {
  const text = useTranslations('admin')
  const { writeMoment } = useAdminFormats()

  return (
    <div id={kind} className={styles.place}>
      <Card title={text(`setup.steps.${kind}`)} description={text(`services.about.${kind}`)}>
        <div className={styles.content}>
          <div className={styles.state}>
            <StateLabel look={saved ? 'good' : 'warning'}>
              {text(saved ? 'setup.ready' : 'setup.open')}
            </StateLabel>

            {saved && (
              <span className={styles.moment}>
                {text('services.changed', { moment: writeMoment(saved.changed_at) })}
              </span>
            )}
          </div>

          {children}
        </div>
      </Card>
    </div>
  )
}
