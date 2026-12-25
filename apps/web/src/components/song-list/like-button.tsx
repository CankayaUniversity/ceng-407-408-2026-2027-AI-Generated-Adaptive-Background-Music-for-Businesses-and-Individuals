import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { useLikeSong } from '@/components/use-like-song'
import type { Song } from '@/lib/player/song'

import { LikeIcon } from './like-icon'

export function LikeButton({ song }: { song: Song }) {
  const text = useTranslations('player')
  const { isLiked, wasPressed, likeOrUnlike } = useLikeSong(song)

  return (
    <IconButton
      label={`${text(isLiked ? 'unlike' : 'like')}: ${song.title}`}
      Icon={LikeIcon}
      data-liked={isLiked}
      data-pressed={wasPressed}
      onClick={likeOrUnlike}
    />
  )
}
