import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { SongText } from '@/components/song-list/song-text'
import { useSongDetails } from '@/lib/use-song-details'
import type { Song } from '@/lib/player/song'

import styles from './chosen-song.module.css'
import type { Entry } from './entries'
import { HiddenSong } from './hidden-song'

type ChosenSongProps = {
  entry: Entry
  isChosen: boolean
  onChoose: (isChosen: boolean) => void
}

function KnownSong({ song }: { song: Song }) {
  return (
    <span className={styles.song}>
      <span className={styles.cover}>
        <Cover mood={song} />
      </span>

      <SongText song={song} details={useSongDetails(song)} isPlain />
    </span>
  )
}

export function ChosenSong({ entry: { song }, isChosen, onChoose }: ChosenSongProps) {
  const text = useTranslations('playlist')

  return (
    <label className={styles.choice}>
      <input
        type="checkbox"
        className={styles.box}
        aria-label={song?.title ?? text('hiddenSong')}
        checked={isChosen}
        onChange={(event) => onChoose(event.target.checked)}
      />

      {song ? <KnownSong song={song} /> : <HiddenSong />}
    </label>
  )
}
