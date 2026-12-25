import { useTranslations } from 'next-intl'
import { useState } from 'react'

import type { Schema } from '@/lib/api/schema-type'
import { findAudioAddress } from '@/lib/player/songs-api'

import styles from './song-sound.module.css'

export function SongSound({ song }: { song: Schema<'Named'> }) {
  const text = useTranslations('admin.reports')
  const [isSilent, setIsSilent] = useState(false)

  if (isSilent) {
    return (
      <p className={styles.problem} role="status">
        {text('silent')}
      </p>
    )
  }

  return (
    <audio
      className={styles.sound}
      controls
      preload="none"
      src={findAudioAddress(song.id)}
      aria-label={text('listen', { title: song.title ?? text('noTitle') })}
      onError={() => setIsSilent(true)}
    />
  )
}
