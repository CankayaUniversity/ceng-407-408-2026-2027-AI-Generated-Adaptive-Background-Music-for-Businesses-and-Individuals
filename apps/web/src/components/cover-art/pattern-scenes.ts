import { drawArch, drawBox, drawCircle, drawDiamond, repeat, short } from './paths'
import type { Scene } from './scene'

function drawTeeth(edge: number, height: number): string {
  const teeth = repeat(13, () => `l4 ${-height}l4 ${height}`).join('')

  return `M-2 ${edge}${teeth}V${edge + Math.sign(height) * 6}H-2Z`
}

export const drawKilim: Scene = ({ dice, tones }) => {
  const half = 15 + Math.round(dice() * 3)

  const drawRow = (share: number) =>
    repeat(4, (place) => drawDiamond(50 + (place - 1.5) * half * 2, 50, half * share)).join('')

  return [
    { path: drawBox(-2, -2, 102, 13), color: tones.deep },
    { path: drawBox(-2, 87, 102, 102), color: tones.deep },
    { path: drawTeeth(13, -7), color: tones.strong },
    { path: drawTeeth(87, 7), color: tones.strong },
    { path: drawRow(1.55), color: tones.strong, part: 'float' },
    { path: drawRow(1.05), color: tones.main },
    { path: drawRow(0.6), color: tones.bright },
    { path: drawRow(0.24), color: tones.deep },
  ]
}

const tile = 25

function drawTile(x: number, y: number, kind: number): string {
  const right = x + tile
  const low = y + tile
  const turn = `a${tile} ${tile} 0 0 1`

  const shapes = [
    `M${x} ${y}h${tile}${turn} ${-tile} ${tile}Z`,
    `M${right} ${y}v${tile}${turn} ${-tile} ${-tile}Z`,
    `M${right} ${low}h${-tile}${turn} ${tile} ${-tile}Z`,
    `M${x} ${low}v${-tile}${turn} ${tile} ${tile}Z`,
  ]

  return shapes[kind] ?? drawCircle(x + tile / 2, y + tile / 2, tile / 2.6)
}

export const drawTiles: Scene = ({ dice, tones }) => {
  const colors = [tones.main, tones.strong, tones.bright, tones.deep]

  const tiles = repeat(16, (place) => ({
    color: colors[Math.floor(dice() * 4)] ?? tones.main,
    path: drawTile((place % 4) * tile, Math.floor(place / 4) * tile, Math.floor(dice() * 5)),
  }))

  return colors.map((color) => ({
    color,
    path: tiles
      .filter((one) => one.color === color)
      .map(({ path }) => path)
      .join(''),
  }))
}

export const drawArches: Scene = ({ dice, tones }) => {
  const middle = 34 + dice() * 32
  const moon = drawCircle(middle > 50 ? 20 : 80, 24, 9 + dice() * 4)
  const colors = [tones.strong, tones.main, tones.bright, tones.deep]

  return [
    { path: moon, color: tones.bright, part: 'float' },
    ...colors.map((color, place) => ({
      path: drawArch(middle, 104, 84 - place * 20, 88 - place * 14),
      color,
    })),
  ]
}

function findPoint(corner: number, turn: number): string {
  const side = corner === 0 ? 1 : -1

  return `${short(corner + side * Math.cos(turn) * 170)} ${short(100 - Math.sin(turn) * 170)}`
}

export const drawBeams: Scene = ({ dice, tones }) => {
  const corner = dice() > 0.5 ? 100 : 0
  const beam = Math.PI / 18
  const colors = [tones.main, tones.strong, tones.deep]

  const beams = repeat(9, (place) => ({
    path: `M${corner} 100L${findPoint(corner, place * beam)}L${findPoint(corner, (place + 1) * beam)}Z`,
    color: colors[place % 3] ?? tones.main,
    opacity: 0.85,
  }))

  return [
    ...beams,
    { path: drawCircle(corner, 100, 34), color: tones.deep },
    { path: drawCircle(corner, 100, 25), color: tones.bright, part: 'pulse' },
  ]
}

export const drawRings: Scene = ({ dice, tones }) => {
  const x = 30 + dice() * 40
  const y = 34 + dice() * 32

  return [
    { path: drawCircle(x, y, 66), color: tones.main, opacity: 0.45 },
    { path: drawCircle(x, y, 53), color: tones.strong, opacity: 0.8 },
    { path: drawCircle(x, y, 40), color: tones.deep },
    { path: drawCircle(x, y, 28), color: tones.main, part: 'pulse' },
    { path: drawCircle(x, y, 15), color: tones.bright, part: 'pulse' },
    { path: drawCircle(x, y, 4), color: tones.deep },
  ]
}
