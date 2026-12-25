import { PauseIcon, PlayIcon } from '@heroicons/react/24/solid'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { usePlayer } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'

export function PlayButton() {
  const text = useTranslations('player')
  const isPlaying = usePlayer(({ status }) => isActive(status))
  const toggle = usePlayer((player) => player.toggle)

  return (
    <IconButton
      label={text(isPlaying ? 'pause' : 'play')}
      Icon={isPlaying ? PauseIcon : PlayIcon}
      isMain
      onClick={toggle}
    />
  )
}
