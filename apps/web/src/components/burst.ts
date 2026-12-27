import type { Point } from '@/lib/reveal'
import { wantsLessMotion } from '@/lib/wants-less-motion'

import styles from './burst.module.css'

const pictures = {
  heart:
    'M12 20.4S4.4 15.8 4.4 10A4.4 4.4 0 0 1 12 7.4 4.4 4.4 0 0 1 19.6 10c0 5.8-7.6 10.4-7.6 10.4Z',
  note: 'M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0V6l9-2v11.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  spark: 'M12 3c.9 5.4 3.6 8.1 9 9-5.4.9-8.1 3.6-9 9-.9-5.4-3.6-8.1-9-9 5.4-.9 8.1-3.6 9-9Z',
} as const

const kinds = {
  like: ['heart', 'heart', 'spark'],
  music: ['note', 'spark', 'note'],
  magic: ['spark', 'note', 'spark'],
} as const

const colors = ['--color-mood-1', '--color-accent', '--color-mood-3', '--color-mood-5']

const svgSpace = 'http://www.w3.org/2000/svg'
const usualCount = 9

export type BurstKind = keyof typeof kinds

function createPiece(kind: BurstKind, place: number): SVGSVGElement {
  const names = kinds[kind]
  const name = names[place % names.length] ?? 'spark'
  const picture = document.createElementNS(svgSpace, 'svg')
  const path = document.createElementNS(svgSpace, 'path')

  picture.setAttribute('viewBox', '0 0 24 24')
  picture.setAttribute('class', styles[name] ?? '')
  picture.style.color = `var(${colors[place % colors.length] ?? '--color-accent'})`
  path.setAttribute('d', pictures[name])
  picture.append(path)

  return picture
}

function fly(piece: SVGSVGElement, { x, y }: Point, turn: number): Animation {
  const distance = 34 + Math.random() * 46
  const across = Math.cos(turn) * distance
  const down = Math.sin(turn) * distance
  const spin = Math.random() * 120 - 60
  const from = `translate(${x}px, ${y}px) translate(-50%, -50%)`

  return piece.animate(
    [
      { transform: `${from} scale(0)`, opacity: 1 },
      {
        transform: `${from} translate(${across}px, ${down}px) rotate(${spin}deg) scale(1)`,
        opacity: 1,
        offset: 0.45,
      },
      {
        transform: `${from} translate(${across * 1.2}px, ${down * 1.1 + 28}px) rotate(${spin * 1.6}deg) scale(0.5)`,
        opacity: 0,
      },
    ],
    {
      duration: 650 + Math.random() * 350,
      easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
      fill: 'both',
    },
  )
}

export function playBurst(from: Point, kind: BurstKind, count = usualCount) {
  if (wantsLessMotion()) {
    return
  }

  const layer = document.createElement('div')

  layer.className = styles.layer ?? ''
  layer.ariaHidden = 'true'

  const flights = Array.from({ length: count }, (_, place) => {
    const piece = createPiece(kind, place)
    const turn = (place / count) * Math.PI * 2 + Math.random() * 0.5

    layer.append(piece)

    return fly(piece, from, turn)
  })

  document.body.append(layer)

  void Promise.all(flights.map(({ finished }) => finished)).then(() => layer.remove())
}
