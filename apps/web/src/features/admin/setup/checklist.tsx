'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { QueryContent } from '@/components/query-content'

import { StateLabel } from '../parts/state-label'

import styles from './checklist.module.css'
import { setupSteps, type SetupStep } from './setup-steps'
import { useMissingSteps } from './use-missing-steps'

const places: Record<SetupStep, Route> = {
  photo: '/admin/services#photo',
  text: '/admin/services#text',
  music: '/admin/services#music',
  budget: '/admin/budget',
  mail: '/admin/site#mail',
  operator: '/admin/site',
}

export function Checklist() {
  const text = useTranslations('admin.setup')
  const missing = useMissingSteps()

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
                  <Link className={styles.link} href={places[step]}>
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
