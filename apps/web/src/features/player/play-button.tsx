import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { PlaySymbol } from '@/components/play-symbol'
import { usePlayer } from '@/lib/player/player'
import { isActive } from '@/lib/player/player-state'

function usePlaybackActive() {
  return usePlayer(({ status }) => isActive(status))
}

function PlaybackIcon() {
  return <PlaySymbol isPlaying={usePlaybackActive()} />
}

export function PlayButton() {
  const text = useTranslations('player')
  const isPlaying = usePlaybackActive()
  const toggle = usePlayer((player) => player.toggle)

  return (
    <IconButton
      label={text(isPlaying ? 'pause' : 'play')}
      Icon={PlaybackIcon}
      look="play"
      onClick={toggle}
    />
  )
}
