import { CheckIcon, MoonIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { Menu } from '@/components/menu'
import { usePlayer } from '@/lib/player/player'
import { sleepChoices } from '@/lib/player/player-state'

export function SleepMenu() {
  const text = useTranslations('player')
  const sleep = usePlayer((player) => player.sleep)
  const setSleepTimer = usePlayer((player) => player.setSleepTimer)

  return (
    <Menu
      label={text('sleepTimer')}
      trigger={
        <IconButton
          label={`${text('sleepTimer')}: ${text(`sleep.${sleep}`)}`}
          Icon={MoonIcon}
          look="player"
          isPressed={sleep !== 'off'}
        />
      }
      entries={sleepChoices.map((choice) => ({
        label: text(`sleep.${choice}`),
        onSelect: () => setSleepTimer(choice),
        ...(choice === sleep && { Icon: CheckIcon }),
      }))}
    />
  )
}
