import { useTranslations } from 'next-intl'

import type { ProfileTab } from './profile-tab'

export function useProfileTabLabels(): Record<ProfileTab, string> {
  const text = useTranslations()

  return {
    songs: text('profile.songs'),
    playlists: text('library.playlists'),
    followers: text('profile.followers'),
    following: text('profile.following'),
  }
}
