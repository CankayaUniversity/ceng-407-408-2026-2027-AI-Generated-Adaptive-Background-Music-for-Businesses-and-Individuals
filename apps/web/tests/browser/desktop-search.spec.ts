import { expect } from '@playwright/test'

import { test } from './english'
import { openPanel } from './navigation'
import { stateOf } from './people'
import { desktop } from './sizes'

test.use({ storageState: stateOf('kule') })

test('search opens in place at the center of the top bar', async ({ page }) => {
  await page.goto('/home')

  const trigger = page.getByRole('banner').getByRole('button', { name: /^Search,/ })

  await expect(trigger).toBeVisible()

  const bar = await trigger.evaluate((button) => {
    const { x, y, width } = button.getBoundingClientRect()

    return { x, y, width }
  })

  const dialog = await openPanel(page, 'Search')

  await expect(dialog.getByRole('searchbox')).toBeFocused()

  expect(bar.x * 2 + bar.width).toBe(desktop.width)
  expect(bar.width).toBeGreaterThan(desktop.width / 3)
  expect(await dialog.boundingBox()).toMatchObject(bar)
})
