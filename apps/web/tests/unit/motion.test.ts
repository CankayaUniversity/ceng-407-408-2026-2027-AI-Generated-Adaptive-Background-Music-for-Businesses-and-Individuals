import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { fade, move, writeTiming } from '../../src/lib/motion'

test.each([
  ['--ease-out', fade],
  ['--ease-move', move],
])('the code has the time and the curve %s of the styles', (name, movement) => {
  const styles = readFileSync('src/app/globals.css', 'utf8')
  const { duration, easing } = writeTiming(movement)

  expect(styles).toContain(`--time-enter: ${duration}ms;`)
  expect(styles).toContain(`${name}: ${easing};`)
})
