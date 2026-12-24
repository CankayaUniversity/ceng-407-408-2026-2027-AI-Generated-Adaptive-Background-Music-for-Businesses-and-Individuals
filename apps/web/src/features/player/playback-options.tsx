import { useTranslations } from 'next-intl'

import { usePlayer } from './player-provider'
import styles from './playback-options.module.css'
import { sleepChoices } from './use-sleep-timer'

const crossfadeChoices = [0, 3, 6] as const

export function PlaybackOptions() {
  const text = useTranslations('player')
  const { sleep, setSleep, crossfade, setCrossfade } = usePlayer()

  return (
    <div className={styles.options}>
      <label>
        {text('sleepTimer')}

        <select
          value={sleep}
          onChange={(event) =>
            setSleep(sleepChoices.find((choice) => choice === event.target.value) ?? sleep)
          }
        >
          {sleepChoices.map((choice) => (
            <option key={choice} value={choice}>
              {text(`sleep.${choice}`)}
            </option>
          ))}
        </select>
      </label>

      <label>
        {text('crossfade')}

        <select value={crossfade} onChange={(event) => setCrossfade(Number(event.target.value))}>
          {crossfadeChoices.map((choice) => (
            <option key={choice} value={choice}>
              {text(`fade.${choice}`)}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
