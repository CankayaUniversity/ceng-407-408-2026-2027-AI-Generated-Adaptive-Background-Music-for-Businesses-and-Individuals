import { CheckIcon, PlusIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ActionLabel } from '@/components/media/action-label'
import { MemberButton } from '@/components/member-button'
import type { Schema } from '@/lib/api/schema-type'

import { keepInLibrary, type PlaylistChange } from './playlist-change'

type KeepButtonProps = {
  playlist: Schema<'PlaylistDetails'>
  onChange: (change: PlaylistChange) => void
}

export function KeepButton({ playlist: { is_saved: isSaved }, onChange }: KeepButtonProps) {
  const text = useTranslations('playlist')
  const Icon = isSaved ? CheckIcon : PlusIcon

  return (
    <MemberButton onClick={() => onChange(keepInLibrary(!isSaved))}>
      <Icon aria-hidden="true" />

      <ActionLabel>{text(isSaved ? 'unsave' : 'save')}</ActionLabel>
    </MemberButton>
  )
}
