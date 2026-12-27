import { clsx } from 'clsx'
import type { SVGProps } from 'react'

import styles from './moving-icon.module.css'

export type IconPart = {
  path: string
  hover?: string
  origin?: string
  wait?: number
  isFilled?: boolean
}

export function createMovingIcon(parts: readonly IconPart[]) {
  return function MovingIcon({ className, ...svg }: SVGProps<SVGSVGElement>) {
    return (
      <svg {...svg} className={clsx(styles.icon, className)} viewBox="0 0 24 24" aria-hidden="true">
        {parts.map(({ path, hover, origin, wait = 0, isFilled = false }) => (
          <path
            key={path}
            className={clsx(styles.part, isFilled && styles.filled)}
            style={{ '--hover': hover, '--origin': origin, '--wait': `${wait}ms` }}
            d={path}
          />
        ))}
      </svg>
    )
  }
}
