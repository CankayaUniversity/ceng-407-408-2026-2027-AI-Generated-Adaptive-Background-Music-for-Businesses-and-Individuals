import type { Mood } from '@/lib/mood'

function drawWave(level: number, height: number): string {
  return `M0 ${level}q25 ${-height} 50 0t50 0t50 0t50 0V110H0Z`
}

export function drawWaves({ energy }: Mood) {
  const swell = 14 + Math.round((energy + 1) * 8)

  return {
    back: drawWave(58, swell),
    middle: drawWave(74, swell * 0.7),
    front: drawWave(89, 9),
  }
}
