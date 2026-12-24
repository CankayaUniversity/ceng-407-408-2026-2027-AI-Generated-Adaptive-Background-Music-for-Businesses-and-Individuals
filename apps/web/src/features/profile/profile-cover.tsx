import { MusicPattern } from '@/components/music-pattern'

import styles from './profile-cover.module.css'

export function ProfileCover() {
  return (
    <div className={styles.cover}>
      <MusicPattern />
    </div>
  )
}
