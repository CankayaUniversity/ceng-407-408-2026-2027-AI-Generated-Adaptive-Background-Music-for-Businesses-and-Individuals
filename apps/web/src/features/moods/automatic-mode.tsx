import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { Button } from '@/components/button'
import { ChoiceGroup } from '@/components/choice-group'

import styles from './camera.module.css'
import { useAutomaticPhotos, type ReadPhoto } from './use-automatic-photos'

export type Automatic = {
  isOn: boolean
  start: () => void
  stop: () => void
  read: ReadPhoto
}

type AutomaticModeProps = {
  automatic: Automatic
  video?: HTMLVideoElement
  onError: (error: unknown) => void
}

const intervals = ['20', '60', '300'] as const

export function AutomaticMode({ automatic, video, onError }: AutomaticModeProps) {
  const text = useTranslations('mood.automatic')
  const [seconds, setSeconds] = useState<(typeof intervals)[number]>('20')
  const { isOn, start, stop, read } = automatic

  useAutomaticPhotos(isOn ? video : undefined, Number(seconds), read, onError)
  useEffect(() => stop, [stop])

  return (
    <div className={styles.automatic}>
      {isOn ? (
        <p role="status">{text('on', { interval: text(`intervals.${seconds}`) })}</p>
      ) : (
        <ChoiceGroup
          label={text('interval')}
          look="segments"
          choices={intervals.map((value) => ({ value, label: text(`intervals.${value}`) }))}
          value={seconds}
          onChange={setSeconds}
        />
      )}

      <Button disabled={!video} onClick={isOn ? stop : start}>
        {text(isOn ? 'stop' : 'start')}
      </Button>
    </div>
  )
}
