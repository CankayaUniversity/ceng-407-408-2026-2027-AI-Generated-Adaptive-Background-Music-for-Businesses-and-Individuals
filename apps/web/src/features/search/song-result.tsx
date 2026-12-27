import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { Cover } from '@/components/cover'
import { PlaySymbol } from '@/components/play-symbol'
import { SongText } from '@/components/song-list/song-text'
import { usePlaySong } from '@/components/use-play-song'
import { writeSongAddress } from '@/lib/addresses'
import { usePlayer } from '@/lib/player/player'
import type { Song } from '@/lib/player/song'

import styles from './search-results.module.css'

type SongResultProps = {
  song: Song
  songs: readonly Song[]
  index: number
  onChoose: () => void
}

export function SongResult({ song, songs, index, onChoose }: SongResultProps) {
  const text = useTranslations('player')
  const play = usePlayer((player) => player.play)
  const { isCurrent, isPlaying, playOrPause } = usePlaySong(song, () => play(songs, index))

  return (
    <li className={styles.row}>
      <Link className={styles.link} href={writeSongAddress(song.id)} onNavigate={onChoose}>
        <Cover song={song} isLive={isPlaying} />

        <SongText song={song} isCurrent={isCurrent} isPlain />
      </Link>

      <button
        className={styles.play}
        type="button"
        aria-label={`${text(isPlaying ? 'pause' : 'play')}: ${song.title}`}
        onClick={() => {
          playOrPause()
          onChoose()
        }}
      >
        <PlaySymbol isPlaying={isPlaying} />
      </button>
    </li>
  )
}
