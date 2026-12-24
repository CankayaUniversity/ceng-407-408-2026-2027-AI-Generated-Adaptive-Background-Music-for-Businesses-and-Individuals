import { SpeakerWaveIcon, SpeakerXMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'

import { IconButton } from './icon-button'
import { usePlayer } from './player-provider'
import styles from './volume-control.module.css'

export function VolumeControl() {
  const text = useTranslations('player')
  const { volume, setVolume } = usePlayer()

  return (
    <div className={styles.volume}>
      <IconButton
        label={text(volume === 0 ? 'unmute' : 'mute')}
        Icon={volume === 0 ? SpeakerXMarkIcon : SpeakerWaveIcon}
        onClick={() => setVolume(volume === 0 ? 0.7 : 0)}
      />

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        aria-label={text('volume')}
        onChange={(event) => setVolume(Number(event.target.value))}
      />
    </div>
  )
}
