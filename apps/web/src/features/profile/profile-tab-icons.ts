import {
  MusicalNoteIcon,
  QueueListIcon,
  UserGroupIcon,
  UserPlusIcon,
} from '@heroicons/react/24/outline'

import type { ProfileTab } from './profile-tab'

export const profileTabIcons: Record<ProfileTab, typeof MusicalNoteIcon> = {
  songs: MusicalNoteIcon,
  playlists: QueueListIcon,
  followers: UserGroupIcon,
  following: UserPlusIcon,
}
