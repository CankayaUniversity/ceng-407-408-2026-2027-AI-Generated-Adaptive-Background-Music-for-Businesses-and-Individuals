import { clsx } from 'clsx'
import { memo } from 'react'

import { drawCover, type CoverSong } from './cover-art/draw-cover'
import styles from './cover.module.css'

type CoverProps = {
  song: CoverSong
  look?: 'tile' | 'whole'
  isLive?: boolean
}

export const Cover = memo(function Cover({ song, look = 'whole', isLive = false }: CoverProps) {
  const { sky, shapes } = drawCover(song)

  return (
    <svg
      className={clsx(styles.cover, styles[look])}
      style={{ background: `linear-gradient(135deg, ${sky[0]}, ${sky[1]})` }}
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      data-live={isLive || undefined}
    >
      {shapes.map(({ path, color, line, opacity, part }, place) => (
        <path
          key={place}
          className={part && styles[part]}
          d={path}
          fill={line === undefined ? color : 'none'}
          stroke={line === undefined ? undefined : color}
          strokeWidth={line}
          opacity={opacity}
        />
      ))}
    </svg>
  )
})
