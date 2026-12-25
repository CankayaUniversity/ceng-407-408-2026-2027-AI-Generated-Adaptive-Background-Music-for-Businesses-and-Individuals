import { ForwardIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { usePlayer } from '@/lib/player/player'

export function NextButton() {
  const text = useTranslations('player')
  const next = usePlayer((player) => player.next)

  return <IconButton label={text('next')} Icon={ForwardIcon} onClick={next} />
}
