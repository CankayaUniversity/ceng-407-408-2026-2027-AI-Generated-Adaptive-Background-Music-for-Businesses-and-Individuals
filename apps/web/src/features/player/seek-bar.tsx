import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'

import { usePlayer } from '@/lib/player/player'
import { writeTime } from '@/lib/time'

import styles from './seek-bar.module.css'
import { Slider } from './slider'

export function SeekBar() {
  const text = useTranslations('player')
  const position = usePlayer((player) => player.position)
  const length = usePlayer((player) => player.length)
  const seek = usePlayer((player) => player.seek)
  const [wanted, setWanted] = useState<number | null>(null)
  const shown = Math.min(wanted ?? position, length)

  const listenForRelease = useCallback(
    (input: HTMLInputElement) => {
      const release = () => {
        seek(input.valueAsNumber)
        setWanted(null)
      }

      input.addEventListener('change', release)

      return () => input.removeEventListener('change', release)
    },
    [seek],
  )

  return (
    <div className={styles.bar}>
      <span aria-hidden="true">{writeTime(shown)}</span>

      <Slider
        ref={listenForRelease}
        label={text('seek')}
        value={Math.floor(shown)}
        max={Math.floor(length)}
        aria-valuetext={`${writeTime(shown)} / ${writeTime(length)}`}
        onSlide={setWanted}
      />

      <span aria-hidden="true">{writeTime(length)}</span>
    </div>
  )
}
