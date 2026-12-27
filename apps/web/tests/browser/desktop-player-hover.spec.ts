import { expect, type Locator } from '@playwright/test'

import { test } from './listener'

async function geometry(button: Locator) {
  return button.evaluate((element) => {
    const animations = element.getAnimations({ subtree: true })

    for (const animation of animations) {
      animation.finish()
    }

    return [element, ...element.querySelectorAll('svg, path, g')].map((part) => {
      const { x, y, width, height } = part.getBoundingClientRect()

      return [x, y, width, height]
    })
  })
}

test('the player keeps every icon still through hover, press and release', async ({ page }) => {
  const bar = page.getByRole('region', { name: 'Player' })
  const controls = bar.locator('button:visible:has(> svg)')

  await expect(bar).toHaveCSS('opacity', '1')
  await expect(controls.and(page.getByRole('button', { name: 'Shuffle' }))).toBeVisible()
  await expect(controls.and(page.getByRole('button', { name: 'Next song' }))).toBeVisible()

  for (const button of await controls.all()) {
    const label = await button.evaluate((element) => element.ariaLabel ?? element.tagName)
    const rest = await geometry(button)

    await button.hover()
    expect(await geometry(button), label).toEqual(rest)

    await page.mouse.down()
    expect(await geometry(button), label).toEqual(rest)

    await page.mouse.move(0, 0)
    await page.mouse.up()
    expect(await geometry(button), label).toEqual(rest)
  }
})
