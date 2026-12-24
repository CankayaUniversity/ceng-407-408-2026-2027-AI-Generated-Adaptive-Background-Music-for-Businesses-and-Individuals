import { MusicalNoteIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { TwoColumns } from '@/components/two-columns'
import { SongWishes } from '@/features/songs/song-wishes'
import { createPageTitle } from '@/lib/page-title'

export const generateMetadata = () => createPageTitle('create')

export default function CreatePage() {
  const text = useTranslations()

  return (
    <>
      <PageHeader title={text('create.title')} description={text('create.description')} />

      <TwoColumns>
        <SongWishes />

        <EmptyState
          look="quiet"
          title={text('shared.noSongs')}
          description={text('create.noSongsDescription')}
          icon={<MusicalNoteIcon />}
        />
      </TwoColumns>
    </>
  )
}
