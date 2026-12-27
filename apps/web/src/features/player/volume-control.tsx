import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/outline'
import { useFormatter, useTranslations } from 'next-intl'

import { IconButton } from '@/components/icon-button'
import { usePlayer } from '@/lib/player/player'

import { Slider } from './slider'
import styles from './volume-control.module.css'

export function VolumeControl() {
  const text = useTranslations('player')
  const format = useFormatter()
  const volume = usePlayer((player) => (player.isMuted ? 0 : player.volume))
  const setVolume = usePlayer((player) => player.setVolume)
  const toggleMute = usePlayer((player) => player.toggleMute)

  return (
    <div className={styles.volume}>
      <IconButton
        label={text(volume === 0 ? 'unmute' : 'mute')}
        look="player"
        Icon={volume === 0 ? SpeakerXMarkIcon : SpeakerWaveIcon}
        onClick={toggleMute}
      />

      <Slider
        label={text('volume')}
        value={Math.round(volume * 100)}
        max={100}
        step={5}
        aria-valuetext={format.number(volume, { style: 'percent' })}
        onSlide={(percent) => setVolume(percent / 100)}
      />
    </div>
  )
}
