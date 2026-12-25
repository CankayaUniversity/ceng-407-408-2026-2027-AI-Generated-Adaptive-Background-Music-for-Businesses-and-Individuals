import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'

import { profileTabIcons, useProfileTabLabels, type ProfileTab } from './profile-tab'

type ProfileEmptyProps = {
  tab: ProfileTab
  isMe: boolean
}

const ownTexts = {
  songs: 'profile.noSongsDescription',
  playlists: 'library.empty',
  followers: 'profile.noFollowers',
  following: 'profile.noFollowing',
} as const satisfies Record<ProfileTab, string>

const nextSteps = {
  songs: { href: '/create', label: 'profile.makeSong' },
  playlists: { href: '/library', label: 'pages.library' },
  followers: null,
  following: { href: '/explore', label: 'profile.find' },
} as const satisfies Record<ProfileTab, unknown>

export function ProfileEmpty({ tab, isMe }: ProfileEmptyProps) {
  const text = useTranslations()
  const labels = useProfileTabLabels()
  const Icon = profileTabIcons[tab]
  const nextStep = isMe && nextSteps[tab]

  return (
    <EmptyState
      icon={<Icon aria-hidden="true" />}
      title={labels[tab]}
      description={text(isMe ? ownTexts[tab] : `profile.others.${tab}`)}
    >
      {nextStep && (
        <ButtonLink href={nextStep.href} look="primary">
          {text(nextStep.label)}
        </ButtonLink>
      )}
    </EmptyState>
  )
}
