import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { Cover } from '@/components/cover'

import styles from './song-row.module.css'
import { songMoods, type SongName } from './songs'

type SongRowProps = {
  song: SongName
  onPlay: () => void
  children?: ReactNode
}

export function SongRow({ song, onPlay, children }: SongRowProps) {
  const text = useTranslations('player')

  return (
    <li className={styles.row}>
      <button type="button" className={styles.play} onClick={onPlay}>
        <span className={styles.cover}>
          <Cover mood={songMoods[song]} />
        </span>

        {text(`songs.${song}`)}
      </button>

      {children}
    </li>
  )
}
