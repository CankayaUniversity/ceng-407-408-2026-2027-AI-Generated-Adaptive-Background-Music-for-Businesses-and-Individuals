'use client'

import { clsx } from 'clsx'

import { PlaySymbol } from '../play-symbol'

import styles from './play-circle.module.css'

type PlayCircleProps = {
  label: string
  isPlaying: boolean
  isDisabled?: boolean
  size?: 'large' | 'small'
  onClick: () => void
}

export function PlayCircle({
  label,
  isPlaying,
  isDisabled = false,
  size = 'small',
  onClick,
}: PlayCircleProps) {
  return (
    <button
      type="button"
      className={clsx(styles.circle, styles[size])}
      aria-label={label}
      disabled={isDisabled}
      onClick={onClick}
    >
      <PlaySymbol isPlaying={isPlaying} />
    </button>
  )
}
