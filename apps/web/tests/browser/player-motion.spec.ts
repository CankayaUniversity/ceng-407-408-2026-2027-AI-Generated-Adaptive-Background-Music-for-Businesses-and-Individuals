import { expect } from '@playwright/test'

import { test } from './listener'

test('the cover follows playback and the play symbol changes shape', async ({ page }) => {
  const player = page.getByRole('region', { name: 'Player' })
  const play = player.getByRole('button', { name: 'Play', exact: true })
  const pause = player.getByRole('button', { name: 'Pause', exact: true })
  const live = player.locator('svg[data-live]')
  const shape = await play.locator('path').first().getAttribute('d')

  expect(shape).toBeTruthy()
  await expect(live).toHaveCount(0)
  await play.click()
  await expect(live).toHaveCount(1)
  await expect(pause.locator('path')).toHaveCount(2)
  expect(await pause.locator('path').first().getAttribute('d')).not.toBe(shape)
  await pause.click()
  await expect(live).toHaveCount(0)
  await expect(play).toBeVisible()
})

test('the queue and controls stay reachable in short landscape', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: /^Full screen: / }).press('Enter')

  const full = page.getByRole('dialog', { name: 'Full screen' })
  const position = full.getByRole('slider', { name: 'Song position' })
  const rows = full.getByRole('listitem')

  await expect(position).toBeInViewport()
  await full.getByRole('radio', { name: 'Queue' }).check()
  await expect(rows).toHaveCount(4)
  await expect(position).toBeHidden()
  await full.getByRole('radio', { name: 'Now playing' }).check()
  await expect(position).toBeInViewport()
  await expect(rows).toHaveCount(0)
})
