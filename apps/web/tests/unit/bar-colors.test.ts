import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { barColors } from '../../src/lib/bar-colors'

test.each([
  ['main', '--color-surface'],
  ['landing', '--color-landing-top'],
  ['account', '--color-account-top'],
] as const)('the bar of the browser has the colour of the %s pages', (area, name) => {
  const { light, dark } = barColors[area]

  expect(readFileSync('src/app/globals.css', 'utf8')).toContain(
    `${name}: light-dark(${light}, ${dark});`,
  )
})
