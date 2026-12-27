import { useId } from 'react'

import styles from './theme-icon.module.css'

const rays = Array.from({ length: 8 }, (_, place) => place * 45)

const stars = [
  'M17.6 4.2c.1 1 .6 1.5 1.6 1.6-1 .1-1.5.6-1.6 1.6-.1-1-.6-1.5-1.6-1.6 1-.1 1.5-.6 1.6-1.6Z',
  'M20.6 9.4c.1.7.4 1 1.1 1.1-.7.1-1 .4-1.1 1.1-.1-.7-.4-1-1.1-1.1.7-.1 1-.4 1.1-1.1Z',
]

export function ThemeIcon() {
  const id = useId()

  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24" stroke="none">
        <rect width="24" height="24" fill="white" />

        <circle className={styles.shade} cx="16" cy="8" r="5" fill="black" />
      </mask>

      <g mask={`url(#${id})`}>
        <circle className={styles.core} cx="12" cy="12" r="4.5" />
      </g>

      <g className={styles.rays}>
        {rays.map((turn) => (
          <path key={turn} d="M12 3.2v1.9" transform={`rotate(${turn} 12 12)`} />
        ))}
      </g>

      {stars.map((path) => (
        <path key={path} className={styles.star} d={path} />
      ))}
    </svg>
  )
}
