import { FlagIcon, PlusIcon, QueueListIcon, ShareIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { ButtonLink } from '@/components/button-link'
import { IconButton } from '@/components/icon-button'
import { ActionLabel } from '@/components/media/action-label'
import { MemberButton } from '@/components/member-button'
import { LikeIcon } from '@/components/song-list/like-icon'
import { useLikeSong } from '@/components/use-like-song'
import { useQueueSong } from '@/components/use-queue-song'
import { openWindow } from '@/components/windows/window-store'
import type { Schema } from '@/lib/api/schema-type'
import { complaintAddress } from '@/lib/legal-links'
import { useMe } from '@/lib/session/session-provider'

export function SongActions({ song }: { song: Schema<'SongDetails'> }) {
  const text = useTranslations()
  const isGuest = useMe() === null
  const { isLiked, wasPressed, likeOrUnlike } = useLikeSong(song)
  const { addToQueue } = useQueueSong(song)

  return (
    <>
      <IconButton
        label={text('player.like')}
        Icon={LikeIcon}
        isPressed={isLiked}
        data-liked={isLiked}
        data-pressed={wasPressed}
        onClick={likeOrUnlike}
      />

      <IconButton label={text('player.addToQueue')} Icon={QueueListIcon} onClick={addToQueue} />

      <MemberButton onClick={() => openWindow({ name: 'playlist', songs: [song] })}>
        <PlusIcon aria-hidden="true" />

        <ActionLabel>{text('songMenu.addToPlaylist')}</ActionLabel>
      </MemberButton>

      <IconButton
        label={text('songMenu.share')}
        Icon={ShareIcon}
        onClick={() => openWindow({ name: 'share', thing: { kind: 'song', song } })}
      />

      {isGuest && (
        <ButtonLink look="quiet" href={complaintAddress}>
          <FlagIcon aria-hidden="true" />

          {text('legal.complaint')}
        </ButtonLink>
      )}

      {!isGuest && !song.is_mine && (
        <IconButton
          label={text('songMenu.report')}
          Icon={FlagIcon}
          onClick={() => openWindow({ name: 'report', thing: { kind: 'song', song } })}
        />
      )}
    </>
  )
}
