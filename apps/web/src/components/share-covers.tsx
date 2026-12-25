import type { Mood } from '@/lib/mood'

import { chooseCoverColor, coverTones } from './cover-color'
import { drawWaves } from './cover-waves'
import { chooseCoverMoods } from './playlist-cover'

const coverSize = 430
const tileGap = 6

function findTileSize(count: number, place: number) {
  const half = (coverSize - tileGap) / 2
  const isTall = count === 2 || (count === 3 && place === 0)

  return {
    width: count === 1 ? coverSize : half,
    height: count === 1 || isTall ? coverSize : half,
  }
}

function Tile({ mood, width, height }: { mood: Mood; width: number; height: number }) {
  const waves = drawWaves(mood)
  const tones = coverTones[chooseCoverColor(mood)]

  return (
    <svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
      <linearGradient id="sky" x2="1" y2="1">
        <stop stopColor={tones.light} />

        <stop stopColor={tones.soft} offset="1" />
      </linearGradient>

      <rect width="100" height="100" fill="url(#sky)" />

      <path d={waves.back} fill={tones.soft} opacity="0.9" />

      <path d={waves.middle} fill={tones.strong} opacity="0.85" />

      <path d={waves.front} fill={tones.deep} opacity="0.6" />
    </svg>
  )
}

export function ShareCovers({ moods }: { moods: Mood[] }) {
  const tiles = chooseCoverMoods(moods)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: tiles.length === 4 ? 'row' : 'column',
        flexWrap: 'wrap',
        flexShrink: 0,
        gap: tileGap,
        width: coverSize,
        height: coverSize,
        overflow: 'hidden',
        borderRadius: 60,
      }}
    >
      {tiles.map((mood, place) => (
        <Tile key={place} mood={mood} {...findTileSize(tiles.length, place)} />
      ))}
    </div>
  )
}
