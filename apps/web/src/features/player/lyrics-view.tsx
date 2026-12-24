import { useTranslations } from 'next-intl'

import { usePlayer } from './player-provider'
import styles from './lyrics-view.module.css'
import { lyricLines, lyricTimes } from './songs'

export function LyricsView() {
  const text = useTranslations('player')
  const { playlist, position, seek } = usePlayer()
  const { current } = playlist
  const active = lyricTimes.findLastIndex((time) => time <= position)

  if (!current) {
    return null
  }

  return (
    <div className={styles.lyrics}>
      {lyricLines.map((line, place) => (
        <button
          key={line}
          type="button"
          aria-current={place === active ? 'true' : undefined}
          onClick={() => seek(lyricTimes[place] ?? 0)}
        >
          {text(`lyrics.${current}.${line}`)}
        </button>
      ))}

      <p>{text('lyricsNote')}</p>
    </div>
  )
}
