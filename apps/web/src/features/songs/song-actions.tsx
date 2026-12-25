import { FlagIcon, PlusIcon, QueueListIcon, ShareIcon } from '@heroicons/react/24/outline'
import { PauseIcon, PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/button'
import { MemberButton } from '@/components/member-button'
import { LikeIcon } from '@/components/song-list/like-icon'
import { useLikeSong } from '@/components/use-like-song'
import { usePlaySong } from '@/components/use-play-song'
import { useQueueSong } from '@/components/use-queue-song'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'
import { usePlayer } from '@/lib/player/player'

import styles from './song-card.module.css'

export function SongActions({ song }: { song: Schema<'SongDetails'> }) {
  const text = useTranslations()
  const play = usePlayer((player) => player.play)
  const { isPlaying, playOrPause } = usePlaySong(song, () => play([song]))
  const { isLiked, wasPressed, likeOrUnlike } = useLikeSong(song)
  const { addToQueue } = useQueueSong(song)

  return (
    <div className={styles.actions}>
      <Button look="primary" onClick={playOrPause}>
        {isPlaying ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}

        {text(isPlaying ? 'player.pause' : 'player.play')}
      </Button>

      <Button
        aria-pressed={isLiked}
        data-liked={isLiked}
        data-pressed={wasPressed}
        onClick={likeOrUnlike}
      >
        <LikeIcon aria-hidden="true" />

        {text('player.like')}
      </Button>

      <Button onClick={addToQueue}>
        <QueueListIcon aria-hidden="true" />

        {text('player.addToQueue')}
      </Button>

      <MemberButton onClick={() => openWindow({ name: 'playlist', songs: [song] })}>
        <PlusIcon aria-hidden="true" />

        {text('songMenu.addToPlaylist')}
      </MemberButton>

      <Button
        look="quiet"
        onClick={() => openWindow({ name: 'share', thing: { kind: 'song', song } })}
      >
        <ShareIcon aria-hidden="true" />

        {text('songMenu.share')}
      </Button>

      {!song.is_mine && (
        <MemberButton
          look="quiet"
          onClick={() => openWindow({ name: 'report', thing: { kind: 'song', song } })}
        >
          <FlagIcon aria-hidden="true" />

          {text('songMenu.report')}
        </MemberButton>
      )}
    </div>
  )
}
