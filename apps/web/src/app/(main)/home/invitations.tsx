import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'
import { TwoColumns } from '@/components/two-columns'

type InvitationsProps = {
  hasMood: boolean
  hasSongs: boolean
}

export function Invitations({ hasMood, hasSongs }: InvitationsProps) {
  const text = useTranslations()

  if (hasMood && hasSongs) {
    return null
  }

  return (
    <TwoColumns heights="equal">
      {!hasMood && (
        <EmptyState title={text('shared.noMood')} description={text('home.noMoodDescription')}>
          <ButtonLink href="/mood">{text('shared.analyzeMood')}</ButtonLink>
        </EmptyState>
      )}

      {!hasSongs && (
        <EmptyState title={text('shared.noSongs')} description={text('home.noSongsDescription')}>
          <ButtonLink href="/create">{text('pages.create')}</ButtonLink>
        </EmptyState>
      )}
    </TwoColumns>
  )
}
