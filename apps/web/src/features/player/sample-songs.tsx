'use client'

import { PlusIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { Card } from '@/components/card'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import styles from './sample-songs.module.css'
import { SongRow } from './song-row'
import { songNames } from './songs'

export function SampleSongs() {
  const text = useTranslations('player')
  const { play, change } = usePlayer()

  return (
    <Card title={text('samples')} description={text('samplesNote')}>
      <ul className={styles.songs}>
        {songNames.map((song) => (
          <SongRow key={song} song={song} onPlay={() => play(song)}>
            <IconButton
              label={`${text('addToQueue')}: ${text(`songs.${song}`)}`}
              Icon={PlusIcon}
              onClick={() => change({ type: 'enqueue', song })}
            />
          </SongRow>
        ))}
      </ul>
    </Card>
  )
}
