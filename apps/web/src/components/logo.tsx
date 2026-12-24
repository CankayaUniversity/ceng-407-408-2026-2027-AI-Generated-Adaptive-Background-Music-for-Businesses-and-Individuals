import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { logoBars } from './logo-bars'
import { LogoWord } from './logo-word'
import styles from './logo.module.css'

export function Logo() {
  const text = useTranslations('app')
  const id = useId()

  return (
    <svg className={styles.logo} viewBox="205 190 1595 315" role="img" aria-label={text('name')}>
      {logoBars.map(({ name, x, y, width, height, colors, waves }) => (
        <g key={name}>
          <clipPath id={`${id}${name}`}>
            <rect x={x} y={y} width={width} height={height} rx={width / 2} />
          </clipPath>

          <g clipPath={`url(#${id}${name})`}>
            <rect x={x} y={y} width={width} height={height} fill={colors[0]} />

            <path d={waves[0]} fill={colors[1]} />

            <path d={waves[1]} fill={colors[2]} />
          </g>
        </g>
      ))}

      <LogoWord />
    </svg>
  )
}
