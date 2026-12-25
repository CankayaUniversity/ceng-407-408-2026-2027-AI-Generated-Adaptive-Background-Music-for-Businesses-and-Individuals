import {
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

export const profileTabs = ['songs', 'playlists', 'followers', 'following'] as const

export type ProfileTab = (typeof profileTabs)[number]

export const profileTabIcons: Record<ProfileTab, typeof MusicalNoteIcon> = {
  songs: MusicalNoteIcon,
  playlists: QueueListIcon,
  followers: UserGroupIcon,
  following: UserPlusIcon,
}

export function useProfileTabLabels(): Record<ProfileTab, string> {
  const text = useTranslations()

  return {
    songs: text('shared.songs'),
    playlists: text('library.playlists'),
    followers: text('profile.followers'),
    following: text('profile.following'),
  }
}
