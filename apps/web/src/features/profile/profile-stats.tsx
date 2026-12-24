import styles from './profile-stats.module.css'
import { profileTabs, type ProfileTab } from './profile-tab'
import { profileTabIcons } from './profile-tab-icons'
import { useProfileTabLabels } from './use-profile-tab-labels'

type ProfileStatsProps = {
  onSelect: (tab: ProfileTab) => void
}

export function ProfileStats({ onSelect }: ProfileStatsProps) {
  const labels = useProfileTabLabels()

  return (
    <div className={styles.stats}>
      {profileTabs.map((tab) => {
        const Icon = profileTabIcons[tab]

        return (
          <button key={tab} type="button" className={styles.stat} onClick={() => onSelect(tab)}>
            <Icon className={styles.icon} aria-hidden="true" />

            <span className={styles.value}>0</span>

            <span className={styles.label}>{labels[tab]}</span>
          </button>
        )
      })}
    </div>
  )
}
