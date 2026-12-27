import type { Point } from './reveal'

export function findMiddle(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect()

  return { x: left + width / 2, y: top + height / 2 }
}
