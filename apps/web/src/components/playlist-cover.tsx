import { neutralMood, type Mood } from '@/lib/mood'

import { Cover } from './cover'
import styles from './playlist-cover.module.css'

export function chooseCoverMoods(moods: Mood[]): Mood[] {
  return moods.length === 0 ? [neutralMood] : moods.slice(0, 4)
}

export function PlaylistCover({ moods }: { moods: Mood[] }) {
  return (
    <div className={styles.cover}>
      {chooseCoverMoods(moods).map((mood, place) => (
        <Cover key={place} mood={mood} look="tile" />
      ))}
    </div>
  )
}
