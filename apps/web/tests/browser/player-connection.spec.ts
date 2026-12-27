import { expect } from '@playwright/test'

import { test } from './listener'
import { songs } from './visitors'

test('a link without a connection waits and the music goes on', async ({ context, page }) => {
  await page.goto(songs.public)

  const player = page.getByRole('region', { name: 'Player' })
  const maker = page.getByRole('main').getByRole('link', { name: 'Kule Kahve', exact: true })

  await expect(maker).toHaveAttribute('href', '/profile/kule')
  await player.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(player.locator('svg[data-live]')).toBeVisible()

  await context.setOffline(true)
  await maker.click()

  await expect(page.getByText('You have no internet connection.')).toBeVisible()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()

  await context.setOffline(false)

  await expect(page).toHaveURL('/profile/kule')
  await expect(page.getByRole('heading', { level: 1, name: 'Kule Kahve' })).toBeVisible()
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible()
})
