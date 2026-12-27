import { BackwardIcon, ForwardIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { usePlayer } from '@/lib/player/player'

type SkipButtonProps = { direction: 'previous' | 'next' }

export function SkipButton({ direction }: SkipButtonProps) {
  const text = useTranslations('player')
  const skip = usePlayer((player) => player[direction])

  return (
    <IconButton
      label={text(direction)}
      look="player"
      Icon={direction === 'previous' ? BackwardIcon : ForwardIcon}
      onClick={skip}
    />
  )
}
