import {
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { EmptyState } from '@/components/empty-state'

import styles from './profile-lists.module.css'

export function ProfileLists() {
  const text = useTranslations()

  return (
    <div className={styles.lists}>
      <EmptyState
        icon={<MusicalNoteIcon aria-hidden="true" />}
        title={text('profile.songs')}
        description={text('profile.noSongsDescription')}
      >
        <ButtonLink href="/create" look="primary">
          {text('profile.makeSong')}
        </ButtonLink>
      </EmptyState>

      <EmptyState
        icon={<QueueListIcon aria-hidden="true" />}
        title={text('library.playlists')}
        description={text('library.empty')}
      >
        <ButtonLink href="/library">{text('pages.library')}</ButtonLink>
      </EmptyState>

      <EmptyState
        icon={<UserGroupIcon aria-hidden="true" />}
        title={text('profile.followers')}
        description={text('profile.noFollowers')}
      />

      <EmptyState
        icon={<UserPlusIcon aria-hidden="true" />}
        title={text('profile.following')}
        description={text('profile.noFollowing')}
      >
        <ButtonLink href="/explore">{text('profile.find')}</ButtonLink>
      </EmptyState>
    </div>
  )
}
