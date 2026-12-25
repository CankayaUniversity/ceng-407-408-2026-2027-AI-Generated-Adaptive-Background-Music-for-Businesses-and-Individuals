import { useFormatter } from 'next-intl'

import type { Schema } from '@/lib/api/schema-type'

import styles from './profile-stats.module.css'
import { profileTabIcons, profileTabs, useProfileTabLabels, type ProfileTab } from './profile-tab'

type ProfileStatsProps = {
  profile: Schema<'Profile'>
  onSelect: (tab: ProfileTab) => void
}

export function ProfileStats({ profile, onSelect }: ProfileStatsProps) {
  const labels = useProfileTabLabels()
  const format = useFormatter()

  const counts: Record<ProfileTab, number> = {
    songs: profile.song_count,
    playlists: profile.playlist_count,
    followers: profile.follower_count,
    following: profile.following_count,
  }

  return (
    <div className={styles.stats}>
      {profileTabs.map((tab) => {
        const Icon = profileTabIcons[tab]

        return (
          <button key={tab} type="button" className={styles.stat} onClick={() => onSelect(tab)}>
            <Icon className={styles.icon} aria-hidden="true" />

            <span className={styles.value}>{format.number(counts[tab])}</span>

            <span className={styles.label}>{labels[tab]}</span>
          </button>
        )
      })}
    </div>
  )
}
