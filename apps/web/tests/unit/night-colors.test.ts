import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { nightColors, nightPicture } from '../../src/lib/night-colors'

const styles = readFileSync('src/app/globals.css', 'utf8')

test.each([
  ['green', '--color-wave-green'],
  ['clear', '--color-wave-clear'],
  ['blue', '--color-wave-blue'],
  ['mint', '--color-wave-mint'],
  ['sky', '--color-wave-sky'],
  ['text', '--color-night-text'],
] as const)('the share picture has the %s of the start page', (color, name) => {
  expect(styles).toContain(`${name}: ${nightColors[color]};`)
})

test('the share picture has the background of the start page', () => {
  expect(styles).toContain(`--picture-night: ${nightPicture};`)
})
