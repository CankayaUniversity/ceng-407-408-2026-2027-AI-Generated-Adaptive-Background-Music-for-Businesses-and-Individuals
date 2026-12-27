import { drawBar, drawBox, drawCircle, repeat, short } from './paths'
import type { CoverShape, Scene } from './scene'

export const drawStrings: Scene = ({ dice, tones }) => {
  const bend = 18 + dice() * 26
  const start = 12 + dice() * 12
  const colors = [tones.strong, tones.deep, tones.main]

  const strings = repeat(9, (place): CoverShape => {
    const y = short(start + place * 8.6)
    const swing = Math.sin((place / 8) * Math.PI) * bend

    return {
      path: `M-4 ${y}C28 ${short(y - swing)} 66 ${short(y + swing)} 104 ${y}`,
      color: colors[place % 3] ?? tones.main,
      line: place % 3 === 1 ? 2.6 : 1.5,
    }
  })

  return [
    {
      path: drawCircle(24 + dice() * 52, 50, 24 + dice() * 6),
      color: tones.bright,
      opacity: 0.95,
      part: 'float',
    },
    ...strings,
  ]
}

export const drawOrbits: Scene = ({ dice, tones }) => {
  const x = 38 + dice() * 24
  const y = 40 + dice() * 20

  const drawMoon = (distance: number, size: number, color: string): CoverShape => {
    const angle = dice() * Math.PI * 2

    return {
      path: drawCircle(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, size),
      color,
      part: 'float',
    }
  }

  return [
    { path: drawCircle(x, y, 58), color: tones.deep, opacity: 0.28 },
    { path: drawCircle(x, y, 44), color: tones.main, line: 1.2, opacity: 0.7 },
    { path: drawCircle(x, y, 31), color: tones.bright, line: 1.2, opacity: 0.75 },
    { path: drawCircle(x, y, 17), color: tones.strong, part: 'pulse' },
    { path: drawCircle(x - 5, y - 5, 6), color: tones.bright, opacity: 0.55, part: 'pulse' },
    drawMoon(44, 6.5, tones.main),
    drawMoon(31, 4.5, tones.bright),
    drawMoon(44, 3, tones.bright),
  ]
}

export const drawBlocks: Scene = ({ dice, tones }) => {
  const x = 34 + dice() * 30
  const y = 30 + dice() * 34
  const length = Math.max(14, x - 18)

  return [
    { path: drawBox(-2, -2, x, y), color: tones.deep },
    { path: drawBox(x, y, 102, 102), color: tones.strong },
    { path: drawCircle(x, y, 25), color: tones.bright, part: 'pulse' },
    {
      path: `M${short(x)} ${short(y - 25)}a25 25 0 0 1 0 50Z`,
      color: tones.main,
      part: 'pulse',
    },
    { path: drawBar(8, 82, length, 5), color: tones.main },
    { path: drawBar(8, 90, length * 0.6, 5), color: tones.bright },
  ]
}

export const drawBars: Scene = ({ dice, tones }) => {
  const colors = [tones.bright, tones.main, tones.strong, tones.main]

  return [
    { path: drawCircle(26 + dice() * 48, 34, 26), color: tones.deep, opacity: 0.3 },
    ...repeat(7, (place): CoverShape => {
      const height = 24 + dice() * 58

      return {
        path: drawBar(9 + place * 12.2, 50 - height / 2, 8.6, height),
        color: colors[place % 4] ?? tones.main,
        part: 'bounce',
      }
    }),
  ]
}

export const drawBubbles: Scene = ({ dice, tones }) => {
  const drawBubble = (size: number) => drawCircle(14 + dice() * 72, 14 + dice() * 72, size)

  return [
    { path: drawBubble(38), color: tones.main, opacity: 0.85, part: 'float' },
    { path: drawBubble(30), color: tones.strong, opacity: 0.75, part: 'pulse' },
    { path: drawBubble(22), color: tones.bright, opacity: 0.9, part: 'float' },
    { path: drawBubble(12), color: tones.deep, opacity: 0.9, part: 'pulse' },
    { path: drawBubble(5), color: tones.bright },
  ]
}

function drawBolt(x: number, width: number): string {
  const right = x + width

  return [
    `M${short(x)} -4L${short(x - 15)} 38H${short(x + 1)}`,
    `L${short(x - 14)} 104L${short(right + 26)} 30H${short(right + 10)}`,
    `L${short(right + 24)} -4Z`,
  ].join('')
}

export const drawBolts: Scene = ({ dice, tones }) => {
  const shift = dice() * 16 - 8

  return [
    { path: `M-4 104L104 ${short(34 + dice() * 30)}V104Z`, color: tones.deep },
    { path: drawBolt(22 + shift, 2), color: tones.strong, opacity: 0.92, part: 'float' },
    { path: drawBolt(54 + shift, 0), color: tones.main, part: 'pulse' },
    { path: drawCircle(84 + shift / 2, 18, 7), color: tones.bright },
  ]
}
