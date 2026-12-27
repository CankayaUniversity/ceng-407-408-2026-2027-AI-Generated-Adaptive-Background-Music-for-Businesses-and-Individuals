'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'
import type { AdminPlace } from '@/lib/addresses'

import { useAdminAddress } from '../navigation/use-admin-address'
import { StateLabel } from '../parts/state-label'

import styles from './checklist.module.css'
import { setupSteps, type SetupStep } from './setup-steps'
import { useMissingSteps } from './use-missing-steps'

const places: Record<SetupStep, AdminPlace> = {
  photo: '/services#photo',
  text: '/services#text',
  music: '/services#music',
  budget: '/budget',
  mail: '/site#mail',
  operator: '/site',
}

export function Checklist() {
  const text = useTranslations('admin.setup')
  const missing = useMissingSteps()
  const writeAddress = useAdminAddress()

  return (
    <Card title={text('title')}>
      <QueryContent query={missing} loading={<LoadingRows count={3} />}>
        {(steps) => (
          <div className={styles.content}>
            <p>
              {steps.length === 0 ? text('complete') : text('missing', { count: steps.length })}
            </p>

            <ul className={styles.steps}>
              {setupSteps.map((step) => (
                <li key={step} className={styles.step}>
                  <Link className={styles.link} href={writeAddress(places[step])}>
                    {text(`steps.${step}`)}
                  </Link>

                  <StateLabel look={steps.includes(step) ? 'warning' : 'good'}>
                    {text(steps.includes(step) ? 'open' : 'ready')}
                  </StateLabel>
                </li>
              ))}
            </ul>
          </div>
        )}
      </QueryContent>
    </Card>
  )
}
