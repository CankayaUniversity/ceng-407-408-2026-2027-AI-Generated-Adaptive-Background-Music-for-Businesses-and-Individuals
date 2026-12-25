'use client'

import { useTranslations } from 'next-intl'

import { LoadingCards } from '@/components/loading-cards'
import { PageHeader } from '@/components/page-header'
import { QueryContent } from '@/components/query-content'
import { TwoColumns } from '@/components/two-columns'
import { api } from '@/lib/api/browser'
import type { Schema } from '@/lib/api/schema-type'

import { Checklist } from '../setup/checklist'

import { LanguageModelForm } from './language-model-form'
import { MusicForm } from './music-form'
import { ServiceCard } from './service-card'

type SavedProvider = Schema<'SavedProvider'>
type ServiceKind = SavedProvider['settings']['kind']

function find(providers: SavedProvider[], kind: ServiceKind) {
  return providers.find(({ settings }) => settings.kind === kind)
}

export function Services() {
  const text = useTranslations('admin')
  const providers = api.useQuery('get', '/api/admin/providers')

  return (
    <>
      <PageHeader title={text('pages.services')} description={text('services.description')} />

      <Checklist />

      <QueryContent query={providers} loading={<LoadingCards count={3} />}>
        {(saved) => (
          <TwoColumns>
            <ServiceCard kind="photo" saved={find(saved, 'photo')}>
              <LanguageModelForm kind="photo" saved={find(saved, 'photo')} />
            </ServiceCard>

            <ServiceCard kind="text" saved={find(saved, 'text')}>
              <LanguageModelForm kind="text" saved={find(saved, 'text')} />
            </ServiceCard>

            <ServiceCard kind="music" saved={find(saved, 'music')}>
              <MusicForm saved={find(saved, 'music')} />
            </ServiceCard>
          </TwoColumns>
        )}
      </QueryContent>
    </>
  )
}
