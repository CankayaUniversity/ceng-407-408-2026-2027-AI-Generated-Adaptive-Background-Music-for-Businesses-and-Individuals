import { UserIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { NightBackdrop } from '@/components/night-backdrop'

import styles from './profile-header.module.css'
import { ProfileStats } from './profile-stats'
import type { ProfileTab } from './profile-tab'

type ProfileHeaderProps = {
  onSelect: (tab: ProfileTab) => void
}

export function ProfileHeader({ onSelect }: ProfileHeaderProps) {
  const text = useTranslations('pages')

  return (
    <header className={styles.header}>
      <NightBackdrop still />

      <div className={styles.body}>
        <div className={styles.identity}>
          <span className={styles.avatar} aria-hidden="true">
            <UserIcon />
          </span>

          <h1 className={styles.name}>{text('profile')}</h1>
        </div>

        <ProfileStats onSelect={onSelect} />
      </div>
    </header>
  )
}
