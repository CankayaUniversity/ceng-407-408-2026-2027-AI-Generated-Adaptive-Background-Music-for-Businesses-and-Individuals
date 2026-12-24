import {
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { ButtonLink } from '@/components/button-link'
import { ChoiceGroup } from '@/components/choice-group'
import { EmptyState } from '@/components/empty-state'

import { profileTabs, type ProfileTab } from './profile-tab'
import { profileTabIcons } from './profile-tab-icons'
import styles from './profile-tabs.module.css'
import { useProfileTabLabels } from './use-profile-tab-labels'

type ProfileTabsProps = {
  tab: ProfileTab
  onSelect: (tab: ProfileTab) => void
}

export function ProfileTabs({ tab, onSelect }: ProfileTabsProps) {
  const text = useTranslations()
  const labels = useProfileTabLabels()

  const panels: Record<ProfileTab, ReactNode> = {
    songs: (
      <EmptyState
        icon={<MusicalNoteIcon aria-hidden="true" />}
        title={text('shared.noSongs')}
        description={text('profile.noSongsDescription')}
      >
        <ButtonLink href="/create" look="primary">
          {text('profile.makeSong')}
        </ButtonLink>
      </EmptyState>
    ),
    playlists: (
      <EmptyState
        icon={<QueueListIcon aria-hidden="true" />}
        title={labels.playlists}
        description={text('library.empty')}
      >
        <ButtonLink href="/library" look="primary">
          {text('pages.library')}
        </ButtonLink>
      </EmptyState>
    ),
    followers: (
      <EmptyState
        icon={<UserGroupIcon aria-hidden="true" />}
        title={labels.followers}
        description={text('profile.noFollowers')}
      />
    ),
    following: (
      <EmptyState
        icon={<UserPlusIcon aria-hidden="true" />}
        title={labels.following}
        description={text('profile.noFollowing')}
      >
        <ButtonLink href="/explore" look="primary">
          {text('profile.find')}
        </ButtonLink>
      </EmptyState>
    ),
  }

  return (
    <div className={styles.tabs}>
      <div className={styles.bar}>
        <ChoiceGroup
          label={text('pages.profile')}
          look="tabs"
          choices={profileTabs.map((value) => {
            const Icon = profileTabIcons[value]

            return { value, label: labels[value], icon: <Icon aria-hidden="true" /> }
          })}
          value={tab}
          onChange={onSelect}
        />
      </div>

      {panels[tab]}
    </div>
  )
}
