'use client'

import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'
import { LoadingRows } from '@/components/loading-rows'
import { PageHeader } from '@/components/page-header'
import { QueryContent } from '@/components/query-content'
import { TwoColumns } from '@/components/two-columns'
import { api } from '@/lib/api/browser'

import { DoorCard } from './door-card'
import { MailForm } from './mail-form'
import { SiteForm } from './site-form'
import styles from './site-settings.module.css'

export function SiteSettings() {
  const text = useTranslations('admin')
  const site = api.useQuery('get', '/api/admin/site')
  const mail = api.useQuery('get', '/api/admin/mail')

  return (
    <>
      <PageHeader title={text('pages.site')} description={text('site.description')} />

      <TwoColumns>
        <Card title={text('site.choices')}>
          <QueryContent query={site} loading={<LoadingRows />}>
            {(saved) => <SiteForm saved={saved} />}
          </QueryContent>
        </Card>

        {site.data && <DoorCard webAddress={site.data.web_address} />}

        <div id="mail" className={styles.place}>
          <Card title={text('setup.steps.mail')} description={text('mail.description')}>
            <QueryContent query={mail} loading={<LoadingRows />}>
              {(saved) => <MailForm saved={saved} />}
            </QueryContent>
          </Card>
        </div>
      </TwoColumns>
    </>
  )
}
