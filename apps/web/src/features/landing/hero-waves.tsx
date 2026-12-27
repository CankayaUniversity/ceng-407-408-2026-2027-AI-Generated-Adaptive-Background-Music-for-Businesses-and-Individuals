import { drawWave } from '@/components/cover-art/paths'

import styles from './hero-waves.module.css'

const panels = [
  { sky: '#d6fee4', edge: '#8ef7aa', wave: '#24bb5e', base: '#138546', swell: 17 },
  { sky: '#dbecff', edge: '#78beff', wave: '#2694fe', base: '#004cbc', swell: 24 },
  { sky: '#e8e8fb', edge: '#b3b0fe', wave: '#9081ff', base: '#6b1efd', swell: 28 },
]

export function HeroWaves() {
  return (
    <div className={styles.covers} aria-hidden="true">
      {panels.map(({ sky, edge, wave, base, swell }) => (
        <svg
          key={sky}
          viewBox="0 0 100 100"
          style={{ background: `linear-gradient(135deg, ${sky}, ${edge})` }}
        >
          <path d={drawWave(58, swell, 50)} fill={edge} opacity="0.9" />

          <path d={drawWave(74, swell * 0.7, 50)} fill={wave} opacity="0.85" />

          <path d={drawWave(89, 9, 50)} fill={base} opacity="0.6" />
        </svg>
      ))}
    </div>
  )
}
