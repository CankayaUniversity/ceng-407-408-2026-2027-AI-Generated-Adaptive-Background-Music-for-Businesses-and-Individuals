import { BuildingStorefrontIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Avatar } from '@/components/avatar'
import { MusicPattern } from '@/components/music-pattern'
import { Tags } from '@/components/tags'
import type { Schema } from '@/lib/api/schema-type'

import { ProfileActions } from './profile-actions'
import styles from './profile-header.module.css'
import { ProfileStats } from './profile-stats'
import type { ProfileTab } from './profile-tab'

type ProfileHeaderProps = {
  profile: Schema<'Profile'>
  onSelect: (tab: ProfileTab) => void
}

export function ProfileHeader({ profile, onSelect }: ProfileHeaderProps) {
  const text = useTranslations()

  return (
    <header className={styles.header}>
      <div className={styles.banner}>
        <MusicPattern />
      </div>

      <div className={styles.body}>
        <div className={styles.identity}>
          <span className={styles.avatar}>
            <Avatar name={profile.name} picture={profile.picture} size="large" />
          </span>

          <div className={styles.names}>
            <h1 className={styles.name}>{profile.name}</h1>

            <p className={styles.details}>
              <span>{`@${profile.username}`}</span>

              {profile.venue_type && (
                <span className={styles.venue}>
                  <BuildingStorefrontIcon aria-hidden="true" />

                  {text(`venueTypes.${profile.venue_type}`)}
                </span>
              )}
            </p>
          </div>

          <ProfileActions profile={profile} />
        </div>

        {profile.bio !== '' && <p className={styles.bio}>{profile.bio}</p>}

        {profile.favourite_genres.length > 0 && (
          <Tags tags={profile.favourite_genres.map((genre) => text(`genres.${genre}`))} />
        )}

        <ProfileStats profile={profile} onSelect={onSelect} />
      </div>
    </header>
  )
}
