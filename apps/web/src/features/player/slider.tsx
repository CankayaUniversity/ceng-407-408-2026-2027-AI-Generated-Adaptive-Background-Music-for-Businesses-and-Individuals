import type { ComponentProps } from 'react'

import styles from './slider.module.css'

type SliderProps = Pick<ComponentProps<'input'>, 'ref' | 'step' | 'aria-valuetext'> & {
  label: string
  value: number
  max: number
  onSlide: (value: number) => void
}

export function Slider({ label, value, max, onSlide, ...input }: SliderProps) {
  return (
    <input
      {...input}
      className={styles.slider}
      style={{ '--filled': max > 0 ? value / max : 0 }}
      type="range"
      aria-label={label}
      min={0}
      max={max}
      value={value}
      data-base-ui-swipe-ignore
      onChange={(event) => onSlide(event.target.valueAsNumber)}
    />
  )
}
