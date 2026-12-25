'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { FileLink } from '@/components/file-link'
import { useMakeAgain } from '@/components/use-make-again'
import { openWindow } from '@/components/windows/window-store'
import { ownSongsAddress } from '@/lib/addresses'
import type { Schema } from '@/lib/api/schema-type'
import { findDownloadAddress } from '@/lib/player/songs-api'

import styles from './song-card.module.css'

export function OwnSong({ song }: { song: Schema<'SongDetails'> }) {
  const text = useTranslations()
  const router = useRouter()
  const { makeAgain, isWaiting } = useMakeAgain(song.id, song.title)
  const audience = text(`visibilities.${song.visibility}`)
  const openLibrary = () => router.push(ownSongsAddress)

  return (
    <Card title={text('song.own')} description={text('song.audience', { audience })}>
      <div className={styles.choices}>
        <Button onClick={() => openWindow({ name: 'rename', song })}>
          {text('songMenu.rename')}
        </Button>

        <Button onClick={() => openWindow({ name: 'audience', thing: { kind: 'song', song } })}>
          {text('windows.share.audience')}
        </Button>

        <FileLink file={findDownloadAddress(song.id)}>{text('songMenu.download')}</FileLink>

        <Button disabled={isWaiting} onClick={makeAgain}>
          {text('song.again')}
        </Button>

        <Button
          look="quiet"
          onClick={() => openWindow({ name: 'delete', song, onDeleted: openLibrary })}
        >
          {text('songMenu.delete')}
        </Button>
      </div>
    </Card>
  )
}
