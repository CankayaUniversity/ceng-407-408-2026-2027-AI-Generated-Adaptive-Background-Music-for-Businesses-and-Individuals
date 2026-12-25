import { clsx } from 'clsx'
import Link from 'next/link'

import { writeSongAddress } from '@/lib/addresses'
import type { Song } from '@/lib/player/song'

import { PlayingBars } from './playing-bars'
import styles from './song-text.module.css'

type SongTextProps = {
  song: Song
  details?: string
  isCurrent?: boolean
  isPlain?: boolean
}

export function SongText({
  song,
  details = song.maker.name,
  isCurrent = false,
  isPlain = false,
}: SongTextProps) {
  const title = `${song.title} `

  return (
    <span className={styles.text}>
      <span className={clsx(styles.title, isCurrent && styles.current)}>
        {isCurrent && <PlayingBars />}

        {isPlain ? title : <Link href={writeSongAddress(song.id)}>{title}</Link>}
      </span>

      <span className={styles.details}>{details}</span>
    </span>
  )
}
