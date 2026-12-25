import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/button'
import { ChoiceGroup } from '@/components/choice-group'

import { startAutomaticMode, stopAutomaticMode } from './camera-store'
import styles from './camera.module.css'
import { intervals, type Interval } from './open-camera'

type AutomaticModeProps = {
  interval: Interval | null
  isReady: boolean
}

export function AutomaticMode({ interval, isReady }: AutomaticModeProps) {
  const text = useTranslations('mood.automatic')
  const [wanted, setWanted] = useState<Interval>(interval ?? '20')

  if (interval !== null) {
    return (
      <div className={styles.automatic}>
        <p role="status">{text('on', { interval: text(`intervals.${interval}`) })}</p>

        <Button onClick={stopAutomaticMode}>{text('stop')}</Button>
      </div>
    )
  }

  return (
    <div className={styles.automatic}>
      <ChoiceGroup
        label={text('interval')}
        look="segments"
        choices={intervals.map((value) => ({ value, label: text(`intervals.${value}`) }))}
        value={wanted}
        onChange={setWanted}
      />

      <Button disabled={!isReady} onClick={() => startAutomaticMode(wanted)}>
        {text('start')}
      </Button>
    </div>
  )
}
