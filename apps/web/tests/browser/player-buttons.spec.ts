import { expect, type Locator } from '@playwright/test'

import { test } from './listener'

async function finishTransitions(button: Locator) {
  await button.evaluate((element) => {
    for (const animation of element.getAnimations({ subtree: true })) {
      animation.finish()
    }
  })
}

async function centerOffset(button: Locator) {
  return button.evaluate((element) => {
    const target = element.getBoundingClientRect()
    const icon = element.querySelector('svg')
    const matrix = icon?.getScreenCTM()

    if (!icon || !matrix) {
      throw new Error('The play symbol is missing')
    }

    const { width, height } = icon.viewBox.baseVal
    const center = new DOMPoint(width / 2, height / 2).matrixTransform(matrix)

    return Math.hypot(
      center.x - target.x - target.width / 2,
      center.y - target.y - target.height / 2,
    )
  })
}

test('play and pause keep their target and icon centered', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })
  const toggle = player.getByRole('button', { name: /^(Play|Pause)$/ })

  await expect(player).toHaveCSS('opacity', '1')

  const rest = await toggle.boundingBox()

  await toggle.hover()
  await page.mouse.down()
  await finishTransitions(toggle)

  expect(await toggle.boundingBox()).toEqual(rest)
  expect(await centerOffset(toggle)).toBeLessThan(0.1)

  await page.mouse.up()
  await expect(toggle).toHaveAccessibleName('Pause')
  await finishTransitions(toggle)

  expect(await toggle.boundingBox()).toEqual(rest)
  expect(await centerOffset(toggle)).toBeLessThan(0.1)

  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Play')
})

test('a keyboard shortcut changes the symbol immediately', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })
  const toggle = player.getByRole('button', { name: /^(Play|Pause)$/ })

  await expect(toggle).toHaveAccessibleName('Play')
  await page.keyboard.press('Space')
  await expect(toggle).toHaveAccessibleName('Pause')
  await expect(toggle.locator('svg path').first()).toHaveCSS('transition-duration', '0s')

  await toggle.press('Enter')
  await expect(toggle).toHaveAccessibleName('Play')
  await expect(toggle.locator('svg path').first()).toHaveCSS('transition-duration', '0s')
})

test('the full player keeps its controls in place across repeat modes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: /^Full screen: / }).press('Enter')

  const full = page.getByRole('dialog', { name: 'Full screen' })
  const repeat = full.getByRole('button', { name: /^Repeat/ })
  const toggle = full.getByRole('button', { name: /^(Play|Pause)$/ })

  await expect(full).toHaveCSS('opacity', '1')

  const rest = await toggle.boundingBox()

  await toggle.click()
  await expect(toggle).toHaveAccessibleName('Pause')
  await expect(toggle.locator('svg path').first()).toHaveCSS('transition-duration', '0s')

  for (const name of ['Repeat all', 'Repeat one song', 'Repeat is off']) {
    await repeat.click()
    await expect(repeat).toHaveAccessibleName(name)
    await expect(repeat).toHaveAttribute('aria-pressed', String(name !== 'Repeat is off'))
    await expect(repeat.locator('svg')).toHaveCSS('transform', 'none')
    await expect(repeat.locator('path')).toHaveCSS('transform', 'none')
    expect(await toggle.boundingBox()).toEqual(rest)
  }
})
