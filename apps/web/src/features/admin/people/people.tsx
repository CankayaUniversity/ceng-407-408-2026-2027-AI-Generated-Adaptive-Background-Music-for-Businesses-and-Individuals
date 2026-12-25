'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { PageHeader } from '@/components/page-header'
import { Tabs } from '@/components/tabs'

import { Accounts } from './accounts'
import { Invitations } from './invitations'

type View = 'accounts' | 'invitations'

export function People({ firstWords }: { firstWords: string }) {
  const text = useTranslations('admin')
  const [view, setView] = useState<View>('accounts')

  return (
    <>
      <PageHeader title={text('pages.people')} description={text('people.description')} />

      <Tabs
        label={text('people.views')}
        value={view}
        onChange={setView}
        tabs={[
          {
            value: 'accounts',
            label: text('people.accounts'),
            content: <Accounts firstWords={firstWords} />,
          },
          {
            value: 'invitations',
            label: text('people.invitations'),
            content: <Invitations />,
          },
        ]}
      />
    </>
  )
}
