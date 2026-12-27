import { drawBox, drawCircle, drawWave, repeat, short } from './paths'
import type { Scene } from './scene'

const bottom = 104

export const drawSea: Scene = ({ dice, tones, mood }) => {
  const swell = 12 + (mood.energy + 1) * 9
  const sun = drawCircle(22 + dice() * 56, 24 + dice() * 14, 9 + dice() * 9)

  return [
    { path: sun, color: tones.bright, part: 'float' },
    {
      path: drawWave(56, swell, dice() * 40),
      color: tones.main,
      opacity: 0.55,
      part: 'drift',
    },
    {
      path: drawWave(70, swell * 0.8, dice() * 40),
      color: tones.strong,
      opacity: 0.75,
      part: 'back',
    },
    {
      path: drawWave(86, swell * 0.55, dice() * 40),
      color: tones.deep,
      opacity: 0.85,
      part: 'drift',
    },
  ]
}

function drawHill(left: number, curve: string, right: number): string {
  return `M-5 ${short(left)}Q${curve}T108 ${short(right)}V110H-5Z`
}

export const drawHills: Scene = ({ dice, tones }) => {
  const sun = drawCircle(25 + dice() * 50, 36, 15 + dice() * 5)
  const lean = dice() * 20 - 10
  const far = `${short(24 + lean)} ${short(34 + dice() * 8)} 54 62`
  const middle = `${short(30 - lean)} ${short(52 + dice() * 10)} 62 76`
  const near = `${short(40 + lean)} ${short(74 + dice() * 8)} 108 ${short(90 + lean / 3)}`

  return [
    { path: sun, color: tones.bright, part: 'float' },
    { path: drawHill(60 + lean / 2, far, 52 + lean), color: tones.main, opacity: 0.85 },
    { path: drawHill(80 - lean / 2, middle, 70 - lean / 2), color: tones.strong },
    { path: `M-5 92Q${near}V110H-5Z`, color: tones.deep },
  ]
}

function drawLeaf(root: number, degrees: number, length: number, width: number): string {
  const angle = ((degrees - 90) * Math.PI) / 180
  const side = angle + Math.PI / 2
  const along = [Math.cos(angle) * length, Math.sin(angle) * length] as const
  const across = [Math.cos(side) * width, Math.sin(side) * width] as const
  const tip = `${short(root + along[0])} ${short(bottom + along[1])}`

  const bend = (direction: number) =>
    `${short(root + along[0] * 0.55 + across[0] * direction)} ${short(bottom + along[1] * 0.55 + across[1] * direction)}`

  return `M${short(root)} ${bottom}Q${bend(1)} ${tip}Q${bend(-1)} ${short(root)} ${bottom}Z`
}

export const drawLeaves: Scene = ({ dice, tones }) => {
  const root = 30 + dice() * 40
  const colors = [tones.strong, tones.main, tones.deep]

  return [
    { path: drawCircle(100 - root, 28, 13 + dice() * 5), color: tones.bright, part: 'float' },
    ...repeat(7, (place) => ({
      path: drawLeaf(root, -75 + 25 * place + dice() * 8 - 4, 66 + dice() * 24, 17),
      color: colors[place % 3] ?? tones.main,
      opacity: 0.87,
    })),
  ]
}

export const drawFields: Scene = ({ dice, tones }) => {
  const sun = 24 + dice() * 52

  const drawRow = (place: number) => {
    const top = short(sun + (place - 3) * 7)
    const low = short(sun + (place - 3) * 30)

    return `M${top} 58H${short(top + 3.4)}L${short(low + 14)} 102H${low}Z`
  }

  return [
    { path: drawCircle(sun, 40, 20), color: tones.bright, part: 'float' },
    { path: drawBox(-2, 58, 102, 102), color: tones.deep },
    ...repeat(7, (place) => ({
      path: drawRow(place),
      color: place % 2 === 0 ? tones.strong : tones.main,
      opacity: 0.92,
    })),
  ]
}

export const drawSunset: Scene = ({ dice, tones }) => {
  const sun = 42 + dice() * 16
  const radius = 30

  const cuts = [0.12, 0.34, 0.54, 0.72, 0.88].map((share, place) => ({
    path: drawBox(sun - 32, 46 + radius * share, sun + 32, 47.2 + radius * share + place * 0.75),
    color: tones.deep,
  }))

  return [
    { path: drawCircle(sun, 46, radius), color: tones.bright, part: 'float' },
    ...cuts,
    { path: drawBox(-2, 78, 102, 102), color: tones.deep },
    { path: drawBox(-2, 78, 102, 80), color: tones.main },
    { path: drawBox(-2, 86, 102, 87.6), color: tones.strong },
    { path: drawBox(-2, 94, 102, 95.2), color: tones.main, opacity: 0.8 },
  ]
}
