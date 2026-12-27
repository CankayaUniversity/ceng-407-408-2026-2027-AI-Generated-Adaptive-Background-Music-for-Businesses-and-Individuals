import { useTranslations } from 'next-intl'

import { playBurst } from '@/components/burst'
import { IconButton } from '@/components/icon-button'
import { useLikeSong } from '@/components/use-like-song'
import { findMiddle } from '@/lib/find-middle'
import type { Song } from '@/lib/player/song'
import { useMe } from '@/lib/session/session-provider'

import { LikeIcon } from './like-icon'

export function LikeButton({ song }: { song: Song }) {
  const text = useTranslations('player')
  const me = useMe()
  const { isLiked, wasPressed, likeOrUnlike } = useLikeSong(song)

  return (
    <IconButton
      label={`${text(isLiked ? 'unlike' : 'like')}: ${song.title}`}
      Icon={LikeIcon}
      look="player"
      data-liked={isLiked}
      data-pressed={wasPressed}
      onClick={(event) => {
        if (me && !isLiked) {
          playBurst(findMiddle(event.currentTarget), 'like', 5)
        }

        likeOrUnlike()
      }}
    />
  )
}
