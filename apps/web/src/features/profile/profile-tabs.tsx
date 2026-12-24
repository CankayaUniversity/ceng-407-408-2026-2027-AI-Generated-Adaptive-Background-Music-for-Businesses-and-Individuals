'use client'

import {
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { ButtonLink } from '@/components/button-link'
import { ChoiceGroup } from '@/components/choice-group'
import { EmptyState } from '@/components/empty-state'

import styles from './profile-tabs.module.css'

const tabs = ['songs', 'playlists', 'followers', 'following'] as const

type Tab = (typeof tabs)[number]

export function ProfileTabs() {
  const text = useTranslations()
  const [tab, setTab] = useState<Tab>('songs')

  const labels: Record<Tab, string> = {
    songs: text('profile.songs'),
    playlists: text('library.playlists'),
    followers: text('profile.followers'),
    following: text('profile.following'),
  }

  const panels: Record<Tab, ReactNode> = {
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
          choices={tabs.map((value) => ({ value, label: labels[value] }))}
          value={tab}
          onChange={setTab}
        />
      </div>

      {panels[tab]}
    </div>
  )
}
